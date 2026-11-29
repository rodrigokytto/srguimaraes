import {
  Activity,
  AlertTriangle,
  Boxes,
  Building2,
  Camera,
  FileCheck,
  Layers,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Wrench,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { chamar, dataBr } from "./operacao/api";
import "./operacao/operacao.css";
import PainelBalancaRomaneiosErpKytto from "./PainelBalancaRomaneiosErpKytto";
import PainelCamerasVisionLprErpKytto from "./PainelCamerasVisionLprErpKytto";
import PainelConferencia3WaySupplyChain, {
  brlCentavos,
  type PedidoCompraGravado,
  URL_PEDIDOS_COMPRA,
} from "./PainelConferencia3WaySupplyChain";
import PainelCotacoesRfqErpKytto from "./PainelCotacoesRfqErpKytto";
import PainelLaboratorioConcretoErpKytto from "./PainelLaboratorioConcretoErpKytto";
import PainelMdfeTransporteSefaz from "./PainelMdfeTransporteSefaz";
import PainelOficinaManutencaoErpKytto from "./PainelOficinaManutencaoErpKytto";
import PainelPerdasInventarioErpKytto from "./PainelPerdasInventarioErpKytto";
import PainelTorreAntifraudeErpKytto from "./PainelTorreAntifraudeErpKytto";
import PainelUsinaConcretoTracosErpKytto from "./PainelUsinaConcretoTracosErpKytto";

/**
 * Compras e almoxarifado do ERP gravados por empresa: produtos, locais, saldos, custo médio, curva ABC e movimentos
 * em /api/admin/erp/estoque/*; pedidos de compra, aprovação e cancelamento em /api/admin/erp/compras/pedidos.
 * Nenhum item, saldo, fornecedor ou pedido existe só na tela: sem cadastro, a lista fica vazia.
 */

interface PainelComprasEstoqueErpKyttoProps {
  subAbaAtiva?: string;
  onMudarSubAba?: (subAba: string) => void;
  exibirToast?: (msg: string) => void;
}

export interface ProdutoEstoqueGravado {
  id: string;
  codigo: string;
  descricao: string;
  unidade: string;
  estoqueMinimo: number;
  custoMedioCentavos: number;
  ativo: boolean;
  saldoTotal: number;
  saldosPorLocal: Array<{ localId: string; quantidade: number }>;
  valorEstoqueCentavos: number;
  abaixoDoMinimo: boolean;
}

interface LocalEstoque {
  id: string;
  nome: string;
  tipo: "deposito" | "loja";
  ativo: boolean;
}

interface CurvaAbc {
  criterio: "valor" | "giro";
  periodoDias: number;
  totalSaidas: number;
  itens: Array<{ produtoId: string; classe: "A" | "B" | "C" }>;
}

const URL_ESTOQUE = "/api/admin/erp/estoque";
const paraCentavos = (v: string) => Math.round((Number(v.replace(",", ".")) || 0) * 100);

const ABAS = [
  { id: "almoxarifado", label: "Almoxarifado e estoque", icon: Boxes },
  { id: "conferencia_3way", label: "Conferência 3-way", icon: FileCheck },
  { id: "mdfe_transporte", label: "MDF-e 58 Logística & Cargas", icon: Truck },
  { id: "compras_fornecedores", label: "Pedidos de compra", icon: ShoppingCart },
  { id: "cotacoes_rfq", label: "Cotações RFQ Fornecedores MT", icon: Truck },
  { id: "perdas_inventario", label: "Perdas & Inventário Cíclico", icon: AlertTriangle },
  { id: "usina_concreto", label: "Usina Concreto CCO & Traços", icon: Building2 },
  { id: "fichas_tecnicas", label: "Fichas técnicas e kits", icon: Layers },
  { id: "balanca_romaneios", label: "Balança & Silos CCO", icon: Scale },
  { id: "torre_antifraude", label: "Torre Antifraude Toledo", icon: ShieldCheck },
  { id: "laboratorio_concreto", label: "Laboratório CPs NBR 5739", icon: Activity },
  { id: "cameras_vision_lpr", label: "Câmeras CCO & OCR LPR", icon: Camera },
  { id: "oficina_frotas", label: "Oficina & Manutenção Frotas", icon: Wrench },
];

/** Produtos, locais e curva ABC do estoque gravado da empresa da sessão. */
function useEstoque() {
  const [produtos, setProdutos] = useState<ProdutoEstoqueGravado[] | null>(null);
  const [locais, setLocais] = useState<LocalEstoque[]>([]);
  const [curva, setCurva] = useState<CurvaAbc | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const carregar = useCallback(async () => {
    const [p, l, c] = await Promise.all([
      chamar<{ produtos: ProdutoEstoqueGravado[] }>(`${URL_ESTOQUE}/produtos`),
      chamar<{ locais: LocalEstoque[] }>(`${URL_ESTOQUE}/locais`),
      chamar<CurvaAbc>(`${URL_ESTOQUE}/curva-abc?criterio=valor&dias=90`),
    ]);
    if (!p.ok) {
      setProdutos(null);
      setErro(p.erro);
      return;
    }
    setErro(null);
    setProdutos(p.dados.produtos ?? []);
    setLocais(l.ok ? (l.dados.locais ?? []) : []);
    setCurva(c.ok ? c.dados : null);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);
  return { produtos, locais, curva, erro, setErro, carregar };
}

export default function PainelComprasEstoqueErpKytto({
  subAbaAtiva = "almoxarifado",
  onMudarSubAba,
  exibirToast,
}: PainelComprasEstoqueErpKyttoProps) {
  const [subAba, setSubAba] = useState<string>(subAbaAtiva);
  const [fornecedorSugerido, setFornecedorSugerido] = useState<{ nome: string; cnpj: string } | null>(null);
  useEffect(() => {
    if (subAbaAtiva) setSubAba(subAbaAtiva);
  }, [subAbaAtiva]);
  const mudarAba = (nova: string) => {
    setSubAba(nova);
    onMudarSubAba?.(nova);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div
        style={{
          display: "flex",
          gap: 8,
          background: "#ffffff",
          padding: 8,
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          overflowX: "auto",
        }}
      >
        {ABAS.map((tab) => {
          const Icon = tab.icon;
          const ativo = subAba === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => mudarAba(tab.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                background: ativo ? "#6366f1" : "transparent",
                color: ativo ? "#ffffff" : "#475569",
                fontWeight: ativo ? 700 : 500,
                fontSize: 13,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {subAba === "almoxarifado" && <Almoxarifado exibirToast={exibirToast} />}
      {subAba === "compras_fornecedores" && (
        <PedidosCompra exibirToast={exibirToast} fornecedorSugerido={fornecedorSugerido} />
      )}
      {subAba === "fichas_tecnicas" && (
        <section className="op-cartao">
          <h2>Fichas técnicas e kits</h2>
          <p className="op-vazio">
            Nenhuma ficha técnica gravada no servidor. Os kits ficam no catálogo do ERP (itens e composição) e os
            insumos no estoque desta empresa.
          </p>
        </section>
      )}
      {subAba === "cotacoes_rfq" && (
        <PainelCotacoesRfqErpKytto
          exibirToast={exibirToast}
          onGerarOrdemCompra={(_rfq, forn) => {
            // A cotação escolhe o fornecedor; o pedido é gravado com os produtos do estoque na aba de pedidos.
            setFornecedorSugerido({ nome: forn.fornecedorNome, cnpj: forn.cnpj });
            mudarAba("compras_fornecedores");
            exibirToast?.("Fornecedor da cotação levado ao novo pedido. Escolha os produtos e grave o pedido.");
          }}
        />
      )}
      {subAba === "perdas_inventario" && <PainelPerdasInventarioErpKytto exibirToast={exibirToast} />}
      {subAba === "conferencia_3way" && <PainelConferencia3WaySupplyChain exibirToast={exibirToast} />}
      {subAba === "mdfe_transporte" && <PainelMdfeTransporteSefaz exibirToast={exibirToast} />}
      {subAba === "usina_concreto" && <PainelUsinaConcretoTracosErpKytto exibirToast={exibirToast} />}
      {subAba === "balanca_romaneios" && <PainelBalancaRomaneiosErpKytto exibirToast={exibirToast} />}
      {subAba === "torre_antifraude" && <PainelTorreAntifraudeErpKytto exibirToast={exibirToast} />}
      {subAba === "laboratorio_concreto" && <PainelLaboratorioConcretoErpKytto exibirToast={exibirToast} />}
      {subAba === "cameras_vision_lpr" && <PainelCamerasVisionLprErpKytto exibirToast={exibirToast} />}
      {subAba === "oficina_frotas" && <PainelOficinaManutencaoErpKytto exibirToast={exibirToast} />}
    </div>
  );
}

function Almoxarifado({ exibirToast }: { exibirToast?: (msg: string) => void }) {
  const { produtos, locais, curva, erro, setErro, carregar } = useEstoque();
  const [aviso, setAviso] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [soAbaixoMinimo, setSoAbaixoMinimo] = useState(false);
  const [novoProduto, setNovoProduto] = useState({ codigo: "", descricao: "", unidade: "UN", minimo: "" });
  const [novoLocal, setNovoLocal] = useState({ nome: "", tipo: "deposito" as "deposito" | "loja" });
  const [movimento, setMovimento] = useState<{
    produto: ProdutoEstoqueGravado;
    tipo: "entrada" | "saida" | "ajuste_entrada" | "ajuste_saida";
    localId: string;
    quantidade: string;
    custo: string;
    observacao: string;
  } | null>(null);

  const classe = useMemo(() => new Map((curva?.itens ?? []).map((i) => [i.produtoId, i.classe])), [curva]);
  const nomeLocal = useMemo(() => new Map(locais.map((l) => [l.id, l.nome])), [locais]);
  const filtrados = useMemo(
    () =>
      (produtos ?? []).filter((p) => {
        if (soAbaixoMinimo && !p.abaixoDoMinimo) return false;
        const b = busca.trim().toLowerCase();
        return !b || p.descricao.toLowerCase().includes(b) || p.codigo.toLowerCase().includes(b);
      }),
    [produtos, busca, soAbaixoMinimo],
  );
  const valorTotal = (produtos ?? []).reduce((s, p) => s + p.valorEstoqueCentavos, 0);
  const abaixo = (produtos ?? []).filter((p) => p.abaixoDoMinimo).length;

  const informar = (m: string) => {
    setAviso(m);
    exibirToast?.(m);
  };

  const criarProduto = async () => {
    const r = await chamar<{ produto: ProdutoEstoqueGravado }>(`${URL_ESTOQUE}/produtos`, {
      corpo: {
        codigo: novoProduto.codigo.trim(),
        descricao: novoProduto.descricao.trim(),
        unidade: novoProduto.unidade.trim() || "UN",
        estoqueMinimo: Number(novoProduto.minimo) || 0,
      },
    });
    if (!r.ok) return setErro(r.erro);
    informar(`Produto ${r.dados.produto.codigo} cadastrado.`);
    setNovoProduto({ codigo: "", descricao: "", unidade: "UN", minimo: "" });
    void carregar();
  };

  const criarLocal = async () => {
    const r = await chamar<{ local: LocalEstoque }>(`${URL_ESTOQUE}/locais`, {
      corpo: { nome: novoLocal.nome.trim(), tipo: novoLocal.tipo },
    });
    if (!r.ok) return setErro(r.erro);
    informar(`Local ${r.dados.local.nome} cadastrado.`);
    setNovoLocal({ nome: "", tipo: "deposito" });
    void carregar();
  };

  const movimentar = async () => {
    if (!movimento) return;
    const entrada = movimento.tipo === "entrada" || movimento.tipo === "ajuste_entrada";
    const r = await chamar(`${URL_ESTOQUE}/movimentos`, {
      corpo: {
        produtoId: movimento.produto.id,
        localId: movimento.localId,
        tipo: movimento.tipo,
        quantidade: Number(movimento.quantidade.replace(",", ".")) || 0,
        ...(entrada && movimento.custo ? { custoUnitarioCentavos: paraCentavos(movimento.custo) } : {}),
        ...(movimento.observacao.trim() ? { observacao: movimento.observacao.trim() } : {}),
      },
    });
    if (!r.ok) return setErro(r.erro);
    informar(`Movimento gravado para ${movimento.produto.codigo}.`);
    setMovimento(null);
    void carregar();
  };

  return (
    <div className="op-pagina">
      <section className="op-cartao">
        <h2>Estoque gravado</h2>
        {erro && <p className="op-aviso erro">{erro}</p>}
        {aviso && <p className="op-aviso ok">{aviso}</p>}
        {produtos && (
          <div className="op-grade">
            <div className="op-indicador">
              <strong>{produtos.length}</strong>
              <span>produtos cadastrados</span>
            </div>
            <div className="op-indicador">
              <strong>{brlCentavos(valorTotal)}</strong>
              <span>valor em estoque (custo médio)</span>
            </div>
            <div className="op-indicador">
              <strong>{abaixo}</strong>
              <span>no mínimo ou abaixo</span>
            </div>
            <div className="op-indicador">
              <strong>{curva ? curva.totalSaidas : "—"}</strong>
              <span>saídas nos últimos {curva?.periodoDias ?? 90} dias (base da curva ABC)</span>
            </div>
          </div>
        )}
        <div className="op-form">
          <label>
            Buscar
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Código ou descrição" />
          </label>
          <label>
            <span>
              <input type="checkbox" checked={soAbaixoMinimo} onChange={(e) => setSoAbaixoMinimo(e.target.checked)} />{" "}
              Só no mínimo ou abaixo
            </span>
          </label>
          <div className="op-acoes">
            <button type="button" className="op-botao sec" onClick={() => void carregar()}>
              Atualizar
            </button>
          </div>
        </div>
        {produtos && produtos.length === 0 && (
          <p className="op-vazio">Nenhum produto no estoque desta empresa. Cadastre abaixo.</p>
        )}
        {filtrados.length > 0 && (
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Descrição</th>
                  <th>Saldo por local</th>
                  <th className="op-num">Saldo</th>
                  <th className="op-num">Mínimo</th>
                  <th className="op-num">Custo médio</th>
                  <th className="op-num">Valor</th>
                  <th>ABC</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtrados.map((p) => (
                  <tr key={p.id}>
                    <td>{p.codigo}</td>
                    <td>
                      {p.descricao} {p.abaixoDoMinimo && <span className="op-selo ruim">mínimo</span>}
                    </td>
                    <td>
                      {p.saldosPorLocal.length
                        ? p.saldosPorLocal
                            .map((s) => `${nomeLocal.get(s.localId) ?? s.localId}: ${s.quantidade}`)
                            .join(" · ")
                        : "sem saldo"}
                    </td>
                    <td className="op-num">
                      {p.saldoTotal} {p.unidade}
                    </td>
                    <td className="op-num">{p.estoqueMinimo}</td>
                    <td className="op-num">{brlCentavos(p.custoMedioCentavos)}</td>
                    <td className="op-num">{brlCentavos(p.valorEstoqueCentavos)}</td>
                    <td>{classe.get(p.id) ?? "—"}</td>
                    <td>
                      <button
                        type="button"
                        className="op-botao sec"
                        disabled={locais.length === 0}
                        title={locais.length === 0 ? "Cadastre um local de estoque primeiro." : undefined}
                        onClick={() =>
                          setMovimento({
                            produto: p,
                            tipo: "entrada",
                            localId: locais[0]?.id ?? "",
                            quantidade: "",
                            custo: "",
                            observacao: "",
                          })
                        }
                      >
                        Movimentar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {movimento && (
        <section className="op-cartao">
          <h2>Movimento · {movimento.produto.codigo}</h2>
          <div className="op-form">
            <label>
              Tipo
              <select
                value={movimento.tipo}
                onChange={(e) => setMovimento({ ...movimento, tipo: e.target.value as typeof movimento.tipo })}
              >
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
                <option value="ajuste_entrada">Ajuste de entrada</option>
                <option value="ajuste_saida">Ajuste de saída</option>
              </select>
            </label>
            <label>
              Local
              <select
                value={movimento.localId}
                onChange={(e) => setMovimento({ ...movimento, localId: e.target.value })}
              >
                {locais.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nome}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantidade
              <input
                inputMode="decimal"
                value={movimento.quantidade}
                onChange={(e) => setMovimento({ ...movimento, quantidade: e.target.value })}
              />
            </label>
            {(movimento.tipo === "entrada" || movimento.tipo === "ajuste_entrada") && (
              <label>
                Custo unitário (R$)
                <input
                  inputMode="decimal"
                  value={movimento.custo}
                  onChange={(e) => setMovimento({ ...movimento, custo: e.target.value })}
                />
              </label>
            )}
            <label className="op-inteiro">
              Observação
              <input
                value={movimento.observacao}
                onChange={(e) => setMovimento({ ...movimento, observacao: e.target.value })}
              />
            </label>
            <div className="op-acoes">
              <button type="button" className="op-botao" onClick={() => void movimentar()}>
                Gravar movimento
              </button>
              <button type="button" className="op-botao sec" onClick={() => setMovimento(null)}>
                Cancelar
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="op-cartao">
        <h2>Novo produto</h2>
        <div className="op-form">
          <label>
            Código
            <input
              value={novoProduto.codigo}
              onChange={(e) => setNovoProduto({ ...novoProduto, codigo: e.target.value })}
            />
          </label>
          <label>
            Descrição
            <input
              value={novoProduto.descricao}
              onChange={(e) => setNovoProduto({ ...novoProduto, descricao: e.target.value })}
            />
          </label>
          <label>
            Unidade
            <input
              value={novoProduto.unidade}
              onChange={(e) => setNovoProduto({ ...novoProduto, unidade: e.target.value })}
            />
          </label>
          <label>
            Estoque mínimo
            <input
              inputMode="decimal"
              value={novoProduto.minimo}
              onChange={(e) => setNovoProduto({ ...novoProduto, minimo: e.target.value })}
            />
          </label>
          <div className="op-acoes">
            <button
              type="button"
              className="op-botao"
              disabled={!novoProduto.codigo.trim() || novoProduto.descricao.trim().length < 2}
              onClick={() => void criarProduto()}
            >
              Cadastrar produto
            </button>
          </div>
        </div>
      </section>

      <section className="op-cartao">
        <h2>Locais de estoque</h2>
        {locais.length === 0 ? (
          <p className="op-vazio">Nenhum local cadastrado.</p>
        ) : (
          <p>{locais.map((l) => `${l.nome} (${l.tipo === "loja" ? "loja" : "depósito"})`).join(" · ")}</p>
        )}
        <div className="op-form">
          <label>
            Nome
            <input value={novoLocal.nome} onChange={(e) => setNovoLocal({ ...novoLocal, nome: e.target.value })} />
          </label>
          <label>
            Tipo
            <select
              value={novoLocal.tipo}
              onChange={(e) => setNovoLocal({ ...novoLocal, tipo: e.target.value as "deposito" | "loja" })}
            >
              <option value="deposito">Depósito</option>
              <option value="loja">Loja</option>
            </select>
          </label>
          <div className="op-acoes">
            <button
              type="button"
              className="op-botao"
              disabled={novoLocal.nome.trim().length < 2}
              onClick={() => void criarLocal()}
            >
              Cadastrar local
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

const STATUS_PEDIDO: Record<PedidoCompraGravado["status"], string> = {
  rascunho: "Rascunho",
  aprovado: "Aprovado",
  recebido: "Recebido",
  cancelado: "Cancelado",
};

function PedidosCompra({
  exibirToast,
  fornecedorSugerido,
}: {
  exibirToast?: (msg: string) => void;
  fornecedorSugerido: { nome: string; cnpj: string } | null;
}) {
  const { produtos, locais } = useEstoque();
  const [pedidos, setPedidos] = useState<PedidoCompraGravado[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [form, setForm] = useState({
    fornecedorNome: fornecedorSugerido?.nome ?? "",
    fornecedorCnpj: fornecedorSugerido?.cnpj ?? "",
    localEstoqueId: "",
    previsaoEntrega: "",
    linhas: [] as Array<{ produtoId: string; quantidade: string; preco: string }>,
  });

  const carregar = useCallback(async () => {
    const r = await chamar<{ pedidos: PedidoCompraGravado[] }>(URL_PEDIDOS_COMPRA);
    if (r.ok) {
      setPedidos(r.dados.pedidos ?? []);
      setErro(null);
    } else {
      setPedidos(null);
      setErro(r.erro);
    }
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const informar = (m: string) => {
    setAviso(m);
    exibirToast?.(m);
  };

  const criar = async () => {
    const r = await chamar<{ pedido: PedidoCompraGravado }>(URL_PEDIDOS_COMPRA, {
      corpo: {
        fornecedor: { nome: form.fornecedorNome.trim(), cnpj: form.fornecedorCnpj.trim() },
        localEstoqueId: form.localEstoqueId || locais[0]?.id || "",
        ...(form.previsaoEntrega ? { previsaoEntrega: form.previsaoEntrega } : {}),
        itens: form.linhas.map((l) => ({
          produtoId: l.produtoId,
          descricao: produtos?.find((p) => p.id === l.produtoId)?.descricao ?? l.produtoId,
          quantidade: Number(l.quantidade.replace(",", ".")) || 0,
          valorUnitarioCentavos: paraCentavos(l.preco),
        })),
      },
    });
    if (!r.ok) return setErro(r.erro);
    informar(`Pedido #${r.dados.pedido.numero} gravado como rascunho.`);
    setForm({ fornecedorNome: "", fornecedorCnpj: "", localEstoqueId: "", previsaoEntrega: "", linhas: [] });
    void carregar();
  };

  const acao = async (p: PedidoCompraGravado, tipo: "aprovar" | "cancelar") => {
    let corpo: Record<string, string> = {};
    if (tipo === "cancelar") {
      const motivo = window.prompt("Motivo do cancelamento");
      if (!motivo) return;
      corpo = { motivo };
    }
    const r = await chamar<{ pedido: PedidoCompraGravado }>(`${URL_PEDIDOS_COMPRA}/${p.id}/${tipo}`, { corpo });
    if (!r.ok) return setErro(r.erro);
    informar(`Pedido #${p.numero} ${tipo === "aprovar" ? "aprovado" : "cancelado"}.`);
    void carregar();
  };

  return (
    <div className="op-pagina">
      <section className="op-cartao">
        <h2>Pedidos de compra</h2>
        {erro && <p className="op-aviso erro">{erro}</p>}
        {aviso && <p className="op-aviso ok">{aviso}</p>}
        {pedidos && pedidos.length === 0 && <p className="op-vazio">Nenhum pedido de compra gravado.</p>}
        {pedidos && pedidos.length > 0 && (
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Fornecedor</th>
                  <th>Criado</th>
                  <th>Previsão</th>
                  <th className="op-num">Itens</th>
                  <th className="op-num">Total</th>
                  <th>Situação</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pedidos.map((p) => (
                  <tr key={p.id}>
                    <td>#{p.numero}</td>
                    <td>{p.fornecedor.nome}</td>
                    <td>{dataBr(p.criadoEm)}</td>
                    <td>{dataBr(p.previsaoEntrega)}</td>
                    <td className="op-num">{p.itens.length}</td>
                    <td className="op-num">{brlCentavos(p.totalCentavos)}</td>
                    <td>{STATUS_PEDIDO[p.status]}</td>
                    <td>
                      <div className="op-acoes">
                        {p.status === "rascunho" && (
                          <button type="button" className="op-botao" onClick={() => void acao(p, "aprovar")}>
                            Aprovar
                          </button>
                        )}
                        {(p.status === "rascunho" || p.status === "aprovado") && p.recebimentos.length === 0 && (
                          <button type="button" className="op-botao sec" onClick={() => void acao(p, "cancelar")}>
                            Cancelar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="op-cartao">
        <h2>Novo pedido</h2>
        {produtos && produtos.length === 0 && (
          <p className="op-aviso info">Cadastre os produtos no almoxarifado antes de pedir ao fornecedor.</p>
        )}
        <div className="op-form">
          <label>
            Fornecedor
            <input value={form.fornecedorNome} onChange={(e) => setForm({ ...form, fornecedorNome: e.target.value })} />
          </label>
          <label>
            CNPJ do fornecedor
            <input value={form.fornecedorCnpj} onChange={(e) => setForm({ ...form, fornecedorCnpj: e.target.value })} />
          </label>
          <label>
            Local de entrega
            <select value={form.localEstoqueId} onChange={(e) => setForm({ ...form, localEstoqueId: e.target.value })}>
              {locais.length === 0 && <option value="">Nenhum local cadastrado</option>}
              {locais.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Previsão de entrega
            <input
              type="date"
              value={form.previsaoEntrega}
              onChange={(e) => setForm({ ...form, previsaoEntrega: e.target.value })}
            />
          </label>
        </div>
        {form.linhas.map((l, i) => {
          const alterar = (campo: "produtoId" | "quantidade" | "preco", v: string) =>
            setForm({ ...form, linhas: form.linhas.map((x, j) => (j === i ? { ...x, [campo]: v } : x)) });
          return (
            <div key={`linha-${i}`} className="op-form">
              <label>
                Produto
                <select value={l.produtoId} onChange={(e) => alterar("produtoId", e.target.value)}>
                  {(produtos ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} · {p.descricao}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Quantidade
                <input
                  inputMode="decimal"
                  value={l.quantidade}
                  onChange={(e) => alterar("quantidade", e.target.value)}
                />
              </label>
              <label>
                Preço unitário (R$)
                <input inputMode="decimal" value={l.preco} onChange={(e) => alterar("preco", e.target.value)} />
              </label>
              <div className="op-acoes">
                <button
                  type="button"
                  className="op-botao sec"
                  onClick={() => setForm({ ...form, linhas: form.linhas.filter((_, j) => j !== i) })}
                >
                  Remover
                </button>
              </div>
            </div>
          );
        })}
        <div className="op-acoes">
          <button
            type="button"
            className="op-botao sec"
            disabled={!produtos?.length}
            onClick={() =>
              setForm({
                ...form,
                linhas: [...form.linhas, { produtoId: produtos?.[0]?.id ?? "", quantidade: "", preco: "" }],
              })
            }
          >
            Adicionar item
          </button>
          <button
            type="button"
            className="op-botao"
            disabled={!form.linhas.length || !form.fornecedorNome.trim() || !locais.length}
            onClick={() => void criar()}
          >
            Gravar pedido
          </button>
        </div>
      </section>
    </div>
  );
}
