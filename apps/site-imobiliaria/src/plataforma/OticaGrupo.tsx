import { AlertTriangle, ArrowRight, Glasses, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { type FormEvent, type KeyboardEvent, type ReactNode, useRef, useState } from "react";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { AcoesDoGrupo } from "./AcoesDoGrupo";
import { Carregando, Erro } from "./comum";
import {
  AcoesOs,
  Balcao,
  CalculosReceita,
  ConferenciaRascunho,
  ConsentimentoLembrete,
  EstoqueInteligente,
  Laboratorios,
  LerReceita,
  Metricas,
  type Rascunho,
  RecompraPreditiva,
} from "./OticaInteligente";
import "./grupo.css";
import "./otica.css";

type Resumo = Awaited<ReturnType<typeof api.otica.resumo.query>>;
type Venda = Awaited<ReturnType<typeof api.otica.vendas.listar.query>>[number];
type Receita = Awaited<ReturnType<typeof api.otica.receitas.daPessoa.query>>[number];
type Etapa = Resumo["etapasOs"][number];
type Aba =
  | "balcao"
  | "vendas"
  | "estoque"
  | "inteligencia"
  | "laboratorio"
  | "recompra"
  | "metricas"
  | "receitas"
  | "demonstracao"
  | "crediario"
  | "nfce_caixa";

const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const data = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR");
const cliente = (id: string) => `Cliente ${id.slice(0, 8)}`;
const UUID = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
const STATUS_VENDA: Record<Venda["status"], string> = {
  aberta: "Aberta · pagamento pendente",
  paga: "Paga",
  cancelada: "Cancelada",
  devolvida: "Devolvida",
};
const ETAPA: Record<Etapa, string> = {
  aberta: "Aberta",
  enviada_laboratorio: "Enviada ao laboratório",
  recebida: "Recebida do laboratório",
  conferida: "Conferida",
  entregue: "Entregue ao cliente",
};
const MOTIVO = {
  receita_vencida: "Receita vencida",
  receita_vencendo: "Receita vencendo",
  sem_compra_recente: "Sem compra recente",
} as const;
const PAGAMENTO = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  cartao_debito: "Cartão de débito",
  cartao_credito: "Cartão de crédito",
  crediario: "Crediário",
  convenio: "Convênio",
} as const;

function texto(f: FormData, nome: string) {
  return String(f.get(nome) ?? "").trim();
}
function numero(f: FormData, nome: string) {
  return Number(texto(f, nome).replace(",", "."));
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
      // Erro de validação da própria tela (Error comum) mostra a mensagem; o resto passa pelo tradutor da API.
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

export default function OticaGrupo() {
  const r = useCarregar(async () => api.otica.resumo.query(), []);
  const [aba, setAba] = useState<Aba>("balcao");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando lojas e catálogo da ótica…" />;
  const resumo = r.dados;
  const p = resumo.permissoes;
  const abas: [Aba, string][] = [
    ["balcao", "Balcão"],
    ["vendas", "Vendas"],
    ["estoque", "Estoque por loja"],
    ["inteligencia", "Estoque inteligente"],
    ["laboratorio", "Laboratório"],
    ["recompra", "Recompra"],
    ["metricas", "Indicadores"],
    ["demonstracao", "🔬 Demonstração Lentes"],
    ["crediario", "Crediário"],
    ["nfce_caixa", "Caixa da loja"],
    ...(p.receitaLer || p.receitaGravar ? ([["receitas", "Receitas"]] as [Aba, string][]) : []),
  ];
  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = abas.findIndex(([v]) => v === aba);
    const proxima = abas[(i + (e.key === "ArrowRight" ? 1 : abas.length - 1)) % abas.length];
    if (proxima) {
      setAba(proxima[0]);
      document.getElementById(`aba-otica-${proxima[0]}`)?.focus();
    }
  };
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">{resumo.empresa.nome}</span>
          <h1>Ótica</h1>
          <p>
            Balcão com sugestão de armações, provador e crediário; receita lida pela foto; OS que avisa o cliente;
            estoque que se equilibra entre as lojas; recompra no momento certo e indicadores.
          </p>
        </div>
      </header>
      <AcoesDoGrupo />
      {resumo.exemplo && (
        <p className="grupo-aviso" role="note">
          <AlertTriangle size={16} aria-hidden="true" /> <strong>Dados de exemplo.</strong> Sem banco configurado, esta
          tela mostra lojas, produtos, vendas e OS fictícios, guardados só até o servidor reiniciar. Nada aqui veio dos
          sistemas atuais das óticas.
        </p>
      )}
      {resumo.lojas.length === 0 && !resumo.exemplo && (
        <p className="grupo-aviso" role="note">
          Nenhuma loja cadastrada ainda.{" "}
          {p.estoque
            ? "Cadastre as lojas e o catálogo na aba Estoque por loja."
            : "Peça ao gestor da ótica para cadastrar as lojas."}
        </p>
      )}
      <div className="plat-abas" role="tablist" aria-label="Seções da ótica" onKeyDown={teclado}>
        {abas.map(([v, nome]) => (
          <button
            key={v}
            id={`aba-otica-${v}`}
            type="button"
            role="tab"
            aria-selected={aba === v}
            aria-controls={`painel-otica-${v}`}
            tabIndex={aba === v ? 0 : -1}
            onClick={() => setAba(v)}
          >
            {nome}
          </button>
        ))}
      </div>
      <section role="tabpanel" id={`painel-otica-${aba}`} aria-labelledby={`aba-otica-${aba}`} className="otica-painel">
        {aba === "balcao" && <Balcao resumo={resumo} />}
        {aba === "vendas" && <Vendas resumo={resumo} />}
        {aba === "estoque" && <Estoque resumo={resumo} aoCadastrar={r.recarregar} />}
        {aba === "inteligencia" && <EstoqueInteligente resumo={resumo} />}
        {aba === "laboratorio" && <Laboratorio resumo={resumo} aoMudar={r.recarregar} />}
        {aba === "recompra" && <Recompra resumo={resumo} />}
        {aba === "metricas" && <Metricas />}
        {aba === "receitas" && <Receitas resumo={resumo} />}
        <PaineisAvancadosOtica aba={aba} resumo={resumo} />
      </section>
    </div>
  );
}

function SeletorLoja(props: { resumo: Resumo; valor: string; mudar: (v: string) => void; todas?: boolean }) {
  return (
    <label>
      Loja
      <select value={props.valor} onChange={(e) => props.mudar(e.target.value)}>
        {props.todas && <option value="">Todas as lojas</option>}
        {props.resumo.lojas.map((l) => (
          <option key={l.id} value={l.id}>
            {l.nome}
          </option>
        ))}
      </select>
    </label>
  );
}

// ---------- Vendas ----------

function Vendas({ resumo }: { resumo: Resumo }) {
  const [loja, setLoja] = useState("");
  const vendas = useCarregar(async () => api.otica.vendas.listar.query({ lojaId: loja || undefined }), [loja]);
  const acao = useAcao();
  const nomeLoja = (id: string) => resumo.lojas.find((l) => l.id === id)?.nome ?? "—";
  const estornar = (v: Venda, tipo: "cancelar" | "devolver") => {
    const motivo = window.prompt(tipo === "cancelar" ? "Motivo do cancelamento" : "Motivo da devolução");
    if (!motivo) return;
    void acao
      .executar(
        () =>
          (tipo === "cancelar" ? api.otica.vendas.cancelar : api.otica.vendas.devolver).mutate({ id: v.id, motivo }),
        tipo === "cancelar"
          ? `Venda ${v.numero} cancelada; itens voltaram ao estoque.`
          : `Venda ${v.numero} devolvida; itens voltaram ao estoque.`,
      )
      .then((ok) => ok && vendas.recarregar());
  };
  return (
    <div className="otica-grade">
      {resumo.permissoes.vender && <NovaVenda resumo={resumo} aoRegistrar={vendas.recarregar} />}
      <div className="grupo-cartao">
        <div className="grupo-topo">
          <h2>Vendas</h2>
          <div className="grupo-acoes">
            <SeletorLoja resumo={resumo} valor={loja} mudar={setLoja} todas />
          </div>
        </div>
        {acao.avisos}
        {vendas.erro ? (
          <Erro mensagem={vendas.erro} tentar={vendas.recarregar} />
        ) : !vendas.dados ? (
          <Carregando texto="Carregando vendas…" />
        ) : vendas.dados.length === 0 ? (
          <Vazio>Nenhuma venda registrada {loja ? "nesta loja" : "ainda"}.</Vazio>
        ) : (
          <div className="otica-tabela-rolagem">
            <table className="otica-tabela">
              <caption className="so-leitor">Vendas da ótica</caption>
              <thead>
                <tr>
                  <th scope="col">Número</th>
                  <th scope="col">Data</th>
                  <th scope="col">Loja</th>
                  <th scope="col">Cliente</th>
                  <th scope="col">Itens</th>
                  <th scope="col">Total</th>
                  <th scope="col">Situação</th>
                  {resumo.permissoes.vender && <th scope="col">Ações</th>}
                </tr>
              </thead>
              <tbody>
                {vendas.dados.map((v) => (
                  <tr key={v.id}>
                    <td className="num">{v.numero}</td>
                    <td>{data(v.criadaEm)}</td>
                    <td>{nomeLoja(v.lojaId)}</td>
                    <td title={v.pessoaId}>{cliente(v.pessoaId)}</td>
                    <td>
                      {v.itens.map((i) => (
                        <div key={i.produtoId}>
                          {i.quantidade}× {i.descricao}
                        </div>
                      ))}
                    </td>
                    <td className="num">
                      {reais(v.totalCentavos)}
                      <div className="grupo-ajuda">
                        {PAGAMENTO[v.formaPagamento]}
                        {v.parcelas > 1 ? ` em ${v.parcelas}x` : ""}
                      </div>
                    </td>
                    <td>
                      <span className={`otica-status ${v.status}`}>{STATUS_VENDA[v.status]}</span>
                    </td>
                    {resumo.permissoes.vender && (
                      <td>
                        <div className="grupo-acoes">
                          {v.status === "aberta" && (
                            <>
                              <button
                                type="button"
                                className="plat-botao peq"
                                disabled={acao.ocupado}
                                onClick={() =>
                                  void acao
                                    .executar(
                                      () => api.otica.vendas.pagar.mutate({ id: v.id }),
                                      `Pagamento da venda ${v.numero} confirmado.`,
                                    )
                                    .then((ok) => ok && vendas.recarregar())
                                }
                              >
                                Confirmar pagamento
                              </button>
                              <button
                                type="button"
                                className="plat-botao sec peq"
                                disabled={acao.ocupado}
                                onClick={() => estornar(v, "cancelar")}
                              >
                                Cancelar
                              </button>
                            </>
                          )}
                          {v.status === "paga" && (
                            <button
                              type="button"
                              className="plat-botao sec peq"
                              disabled={acao.ocupado}
                              onClick={() => estornar(v, "devolver")}
                            >
                              Registrar devolução
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function NovaVenda({ resumo, aoRegistrar }: { resumo: Resumo; aoRegistrar: () => void }) {
  // A chave fica a mesma até a venda ser aceita: um clique repetido não baixa o estoque duas vezes.
  const [chave, setChave] = useState(() => crypto.randomUUID());
  const [itens, setItens] = useState([{ chave: crypto.randomUUID(), produtoId: "", quantidade: 1 }]);
  const acao = useAcao();
  const ativos = resumo.produtos.filter((p) => p.ativo);
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const form = e.currentTarget;
    const ok = await acao.executar(async () => {
      const escolhidos = itens
        .filter((i) => i.produtoId)
        .map(({ produtoId, quantidade }) => ({ produtoId, quantidade }));
      if (!escolhidos.length) throw new Error("Escolha pelo menos um produto.");
      await api.otica.vendas.registrar.mutate({
        chave,
        lojaId: texto(f, "loja"),
        pessoaId: texto(f, "pessoa"),
        itens: escolhidos,
        formaPagamento: texto(f, "pagamento") as keyof typeof PAGAMENTO,
        parcelas: numero(f, "parcelas") || 1,
        descontoCentavos: centavos(texto(f, "desconto")),
      });
    }, "Venda registrada e estoque baixado.");
    if (ok) {
      setChave(crypto.randomUUID());
      setItens([{ chave: crypto.randomUUID(), produtoId: "", quantidade: 1 }]);
      form.reset();
      aoRegistrar();
    }
  };
  return (
    <form className="grupo-cartao grupo-form" onSubmit={enviar} aria-labelledby="titulo-nova-venda">
      <h2 id="titulo-nova-venda" className="inteiro">
        Nova venda
      </h2>
      <label>
        Loja
        <select name="loja" required>
          {resumo.lojas
            .filter((l) => l.ativa)
            .map((l) => (
              <option key={l.id} value={l.id}>
                {l.nome}
              </option>
            ))}
        </select>
      </label>
      <BuscaPessoa nome="pessoa" rotulo="Cliente da venda" obrigatorio />
      <fieldset>
        <legend>Itens</legend>
        {itens.map((item, i) => (
          <div className="otica-item inteiro" key={item.chave}>
            <label>
              Produto {i + 1}
              <select
                value={item.produtoId}
                onChange={(e) => setItens(itens.map((x, j) => (j === i ? { ...x, produtoId: e.target.value } : x)))}
              >
                <option value="">Escolha…</option>
                {ativos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.codigo} · {p.descricao} · {reais(p.precoVendaCentavos)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantidade
              <input
                type="number"
                min={1}
                max={50}
                value={item.quantidade}
                onChange={(e) =>
                  setItens(itens.map((x, j) => (j === i ? { ...x, quantidade: Number(e.target.value) } : x)))
                }
              />
            </label>
            {itens.length > 1 && (
              <button
                type="button"
                className="plat-botao sec peq"
                aria-label={`Remover produto ${i + 1}`}
                onClick={() => setItens(itens.filter((_, j) => j !== i))}
              >
                <Trash2 aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
        {itens.length < 20 && (
          <button
            type="button"
            className="plat-botao sec peq inteiro otica-auto"
            onClick={() => setItens([...itens, { chave: crypto.randomUUID(), produtoId: "", quantidade: 1 }])}
          >
            <Plus aria-hidden="true" /> Adicionar produto
          </button>
        )}
      </fieldset>
      <label>
        Forma de pagamento
        <select name="pagamento" defaultValue="pix">
          {Object.entries(PAGAMENTO).map(([v, n]) => (
            <option key={v} value={v}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label>
        Parcelas
        <input name="parcelas" type="number" min={1} max={12} defaultValue={1} />
      </label>
      <label>
        Desconto (R$)
        <input name="desconto" inputMode="decimal" placeholder="0,00" />
      </label>
      <div className="inteiro">
        {acao.avisos}
        <button type="submit" className="plat-botao" disabled={acao.ocupado || !resumo.lojas.length}>
          {acao.ocupado ? "Registrando…" : "Registrar venda e baixar estoque"}
        </button>
      </div>
    </form>
  );
}

// ---------- Estoque ----------

function Estoque({ resumo, aoCadastrar }: { resumo: Resumo; aoCadastrar: () => void }) {
  const [loja, setLoja] = useState(resumo.lojas[0]?.id ?? "");
  const saldos = useCarregar(async () => (loja ? api.otica.estoque.saldos.query({ lojaId: loja }) : []), [loja]);
  const movimentos = useCarregar(
    async () => (loja ? api.otica.estoque.movimentos.query({ lojaId: loja }) : []),
    [loja],
  );
  const acao = useAcao();
  const recarregar = () => {
    saldos.recarregar();
    movimentos.recarregar();
  };
  const itens = saldos.dados?.[0]?.itens ?? [];
  const produto = (id: string) => resumo.produtos.find((p) => p.id === id);
  const movimentar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const form = e.currentTarget;
    const tipo = texto(f, "tipo");
    const ok = await acao.executar(
      () =>
        tipo === "transferencia"
          ? api.otica.estoque.transferir.mutate({
              origemId: loja,
              destinoId: texto(f, "destino"),
              produtoId: texto(f, "produto"),
              quantidade: numero(f, "quantidade"),
              referencia: texto(f, "referencia"),
            })
          : api.otica.estoque.movimentar.mutate({
              lojaId: loja,
              produtoId: texto(f, "produto"),
              tipo: tipo as "entrada" | "ajuste",
              quantidade: numero(f, "quantidade"),
              referencia: texto(f, "referencia"),
            }),
      "Movimento registrado.",
    );
    if (ok) {
      form.reset();
      recarregar();
    }
  };
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <div className="grupo-topo">
          <h2>Saldo por loja</h2>
          <div className="grupo-acoes">
            {resumo.lojas.length > 0 && <SeletorLoja resumo={resumo} valor={loja} mudar={setLoja} />}
          </div>
        </div>
        {!loja ? (
          <Vazio>Nenhuma loja cadastrada.</Vazio>
        ) : saldos.erro ? (
          <Erro mensagem={saldos.erro} tentar={saldos.recarregar} />
        ) : !saldos.dados ? (
          <Carregando texto="Carregando saldos…" />
        ) : itens.length === 0 ? (
          <Vazio>Catálogo vazio: cadastre armações e lentes abaixo.</Vazio>
        ) : (
          <div className="otica-tabela-rolagem">
            <table className="otica-tabela">
              <caption className="so-leitor">Saldo de estoque da loja</caption>
              <thead>
                <tr>
                  <th scope="col">Código</th>
                  <th scope="col">Produto</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((i) => (
                  <tr key={i.produtoId}>
                    <td className="num">{i.codigo}</td>
                    <td>
                      {i.descricao}
                      <div className="grupo-ajuda">{i.marca}</div>
                    </td>
                    <td>{i.tipo === "lente" ? "Lente" : "Armação"}</td>
                    <td className={`num ${i.quantidade === 0 ? "otica-zerado" : ""}`}>
                      {i.quantidade}
                      {i.quantidade === 0 && <span className="so-leitor"> (sem estoque)</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {resumo.permissoes.estoque && loja && itens.length > 0 && (
        <form className="grupo-cartao grupo-form" onSubmit={movimentar} aria-labelledby="titulo-movimento">
          <h2 id="titulo-movimento" className="inteiro">
            Registrar movimento
          </h2>
          <label>
            Tipo
            <select name="tipo" defaultValue="entrada">
              <option value="entrada">Entrada (compra/recebimento)</option>
              <option value="ajuste">Ajuste de inventário (+/−)</option>
              {resumo.lojas.length > 1 && <option value="transferencia">Transferência para outra loja</option>}
            </select>
          </label>
          <label>
            Produto
            <select name="produto" required>
              {itens.map((i) => (
                <option key={i.produtoId} value={i.produtoId}>
                  {i.codigo} · {i.descricao}
                </option>
              ))}
            </select>
          </label>
          <label>
            Quantidade (ajuste aceita negativo)
            <input name="quantidade" type="number" required min={-10000} max={10000} step={1} />
          </label>
          <label>
            Referência (nota, inventário, motivo)
            <input name="referencia" required minLength={3} maxLength={120} />
          </label>
          {resumo.lojas.length > 1 && (
            <label>
              Loja de destino (só transferência)
              <select name="destino">
                {resumo.lojas
                  .filter((l) => l.id !== loja)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nome}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <div className="inteiro">
            {acao.avisos}
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Registrar
            </button>
          </div>
        </form>
      )}
      <div className="grupo-cartao">
        <h2>Últimos movimentos da loja</h2>
        {movimentos.erro ? (
          <Erro mensagem={movimentos.erro} tentar={movimentos.recarregar} />
        ) : !movimentos.dados ? (
          <Carregando texto="Carregando movimentos…" />
        ) : movimentos.dados.length === 0 ? (
          <Vazio>Sem movimentos nesta loja.</Vazio>
        ) : (
          <div className="otica-tabela-rolagem">
            <table className="otica-tabela">
              <caption className="so-leitor">Movimentos de estoque</caption>
              <thead>
                <tr>
                  <th scope="col">Quando</th>
                  <th scope="col">Produto</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Quantidade</th>
                  <th scope="col">Saldo após</th>
                  <th scope="col">Referência</th>
                  <th scope="col">Autor</th>
                </tr>
              </thead>
              <tbody>
                {movimentos.dados.map((m) => (
                  <tr key={m.id}>
                    <td>{new Date(m.em).toLocaleString("pt-BR")}</td>
                    <td>{produto(m.produtoId)?.codigo ?? "—"}</td>
                    <td>{m.tipo}</td>
                    <td className="num">{m.quantidade > 0 ? `+${m.quantidade}` : m.quantidade}</td>
                    <td className="num">{m.saldoApos}</td>
                    <td>{m.referencia}</td>
                    <td>{m.autor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {resumo.permissoes.estoque && <Cadastros resumo={resumo} aoCadastrar={aoCadastrar} />}
    </div>
  );
}

function Cadastros({ resumo, aoCadastrar }: { resumo: Resumo; aoCadastrar: () => void }) {
  const acao = useAcao();
  const [tipo, setTipo] = useState<"armacao" | "lente">("armacao");
  const L = resumo.listas;
  const loja = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const ok = await acao.executar(
      () =>
        api.otica.lojas.salvar.mutate({
          codigo: texto(f, "codigo"),
          nome: texto(f, "nome"),
          cidade: texto(f, "cidade"),
        }),
      "Loja cadastrada.",
    );
    if (ok) aoCadastrar();
  };
  const produto = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const ok = await acao.executar(
      async () =>
        api.otica.produtos.salvar.mutate({
          codigo: texto(f, "codigo"),
          descricao: texto(f, "descricao"),
          marca: texto(f, "marca"),
          tipo: texto(f, "tipo") as "armacao" | "lente",
          categoria: texto(f, "categoria") || undefined,
          precoVendaCentavos: centavos(texto(f, "preco")),
          custoCentavos: centavos(texto(f, "custo")),
          atributos:
            texto(f, "tipo") === "armacao" && texto(f, "formato")
              ? {
                  formato: texto(f, "formato") as never,
                  material: texto(f, "material") as never,
                  estilo: texto(f, "estilo") as never,
                  publico: texto(f, "publico") as never,
                  cor: texto(f, "cor"),
                  larguraTotalMm: texto(f, "largura") ? numero(f, "largura") : undefined,
                  aroVerticalMm: texto(f, "aroVertical") ? numero(f, "aroVertical") : undefined,
                  imagemUrl: texto(f, "imagem") || undefined,
                }
              : undefined,
        }),
      "Produto cadastrado.",
    );
    if (ok) aoCadastrar();
  };
  return (
    <div className="grupo-cartao">
      <h2>Cadastros</h2>
      {acao.avisos}
      <details>
        <summary>Cadastrar loja</summary>
        <form className="grupo-form" onSubmit={loja}>
          <label>
            Código
            <input name="codigo" required pattern="[A-Za-z0-9\-]{2,20}" placeholder="OT-05" />
          </label>
          <label>
            Nome
            <input name="nome" required minLength={2} maxLength={120} />
          </label>
          <label>
            Cidade
            <input name="cidade" required minLength={2} maxLength={80} />
          </label>
          <div className="inteiro">
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Salvar loja
            </button>
          </div>
        </form>
      </details>
      <details>
        <summary>Cadastrar armação ou lente</summary>
        <form className="grupo-form" onSubmit={produto}>
          <label>
            Código
            <input name="codigo" required pattern="[A-Za-z0-9._\-]{2,40}" />
          </label>
          <label>
            Tipo
            <select name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as "armacao" | "lente")}>
              <option value="armacao">Armação</option>
              <option value="lente">Lente</option>
            </select>
          </label>
          <label className="inteiro">
            Descrição
            <input name="descricao" required minLength={2} maxLength={200} />
          </label>
          <label>
            Marca
            <input name="marca" required maxLength={80} />
          </label>
          <label>
            Categoria (opcional)
            <input name="categoria" maxLength={60} placeholder="acetato, metal, monofocal…" />
          </label>
          <label>
            Preço de venda (R$)
            <input name="preco" required inputMode="decimal" placeholder="320,00" />
          </label>
          <label>
            Custo (R$)
            <input name="custo" required inputMode="decimal" placeholder="140,00" />
          </label>
          {tipo === "armacao" && (
            <fieldset>
              <legend>Atributos da armação (sugestão no balcão e provador)</legend>
              <label>
                Formato
                <select name="formato" defaultValue="">
                  <option value="">Sem atributos</option>
                  {L.formatosArmacao.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Material
                <select name="material">
                  {L.materiais.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Estilo
                <select name="estilo">
                  {L.estilos.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Público
                <select name="publico">
                  {L.publicos.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Cor
                <input name="cor" maxLength={40} placeholder="preto, tartaruga, dourado…" />
              </label>
              <label>
                Largura total (mm)
                <input name="largura" type="number" min={100} max={170} step={1} />
              </label>
              <label>
                Altura do aro (mm)
                <input name="aroVertical" type="number" min={15} max={70} step={0.5} />
              </label>
              <label className="inteiro">
                Foto de frente, fundo transparente (endereço https, opcional)
                <input name="imagem" type="url" pattern="https://.*" />
              </label>
            </fieldset>
          )}
          <div className="inteiro">
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Salvar produto
            </button>
          </div>
        </form>
      </details>
    </div>
  );
}

// ---------- Laboratório ----------

function Laboratorio({ resumo, aoMudar }: { resumo: Resumo; aoMudar: () => void }) {
  const ordens = useCarregar(async () => api.otica.os.listar.query(), []);
  const vendas = useCarregar(async () => (resumo.permissoes.os ? api.otica.vendas.listar.query() : []), []);
  const acao = useAcao();
  const [chave, setChave] = useState(() => crypto.randomUUID());
  const nomeLoja = (id: string) => resumo.lojas.find((l) => l.id === id)?.nome ?? "—";
  const proxima = (s: Etapa) => resumo.etapasOs[resumo.etapasOs.indexOf(s) + 1];
  const elegiveis = (vendas.dados ?? []).filter(
    (v) => (v.status === "aberta" || v.status === "paga") && v.itens.some((i) => i.tipo === "lente"),
  );
  const [vendaSel, setVendaSel] = useState("");
  const [labSel, setLabSel] = useState(resumo.laboratorios[0]?.id ?? "");
  const venda = vendaSel || elegiveis[0]?.id || "";
  const sugestao = useCarregar(
    async () => (venda && labSel ? api.otica.os.sugerirPrazo.query({ vendaId: venda, laboratorioId: labSel }) : null),
    [venda, labSel],
  );
  const abrir = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const form = e.currentTarget;
    const ok = await acao.executar(
      () =>
        api.otica.os.abrir.mutate({
          chave,
          vendaId: texto(f, "venda"),
          laboratorioId: labSel || undefined,
          laboratorio: labSel ? undefined : texto(f, "laboratorio"),
          prazoPrometido: texto(f, "prazo") || undefined,
          receitaId: texto(f, "receita") || undefined,
          medidas: {
            aroHorizontalMm: numero(f, "aroH"),
            aroVerticalMm: numero(f, "aroV"),
            ponteMm: numero(f, "ponte"),
            diagonalMaiorMm: numero(f, "diagonal"),
          },
          observacao: texto(f, "observacao") || undefined,
        }),
      "OS aberta.",
    );
    if (ok) {
      setChave(crypto.randomUUID());
      form.reset();
      ordens.recarregar();
    }
  };
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <h2>Ordens de serviço</h2>
        <p className="grupo-ajuda">Atrasadas primeiro. A OS avança uma etapa por vez, na ordem do laboratório.</p>
        {acao.avisos}
        {ordens.erro ? (
          <Erro mensagem={ordens.erro} tentar={ordens.recarregar} />
        ) : !ordens.dados ? (
          <Carregando texto="Carregando ordens de serviço…" />
        ) : ordens.dados.length === 0 ? (
          <Vazio>Nenhuma OS aberta.</Vazio>
        ) : (
          <div className="otica-tabela-rolagem">
            <table className="otica-tabela">
              <caption className="so-leitor">Ordens de serviço de laboratório</caption>
              <thead>
                <tr>
                  <th scope="col">Protocolo</th>
                  <th scope="col">Loja</th>
                  <th scope="col">Laboratório</th>
                  <th scope="col">Lentes</th>
                  <th scope="col">Etapa</th>
                  <th scope="col">Prazo prometido</th>
                  <th scope="col">Tempo na etapa</th>
                  {resumo.permissoes.os && <th scope="col">Ação</th>}
                </tr>
              </thead>
              <tbody>
                {ordens.dados.map((o) => {
                  const seguinte = proxima(o.status);
                  return (
                    <tr key={o.id} className={o.atrasada ? "otica-atrasada" : ""}>
                      <td className="num">{o.protocolo}</td>
                      <td>{nomeLoja(o.lojaId)}</td>
                      <td>{o.laboratorio}</td>
                      <td>
                        {o.lentes.map((l) => (
                          <div key={l.produtoId}>
                            {l.quantidade}× {l.descricao}
                          </div>
                        ))}
                      </td>
                      <td>
                        {ETAPA[o.status]}
                        {o.tipoLente === "multifocal" && <div className="grupo-ajuda">Multifocal</div>}
                        {o.remontagem && (
                          <div className="grupo-ajuda">Remontagem de {o.remontagem.protocoloOrigem}</div>
                        )}
                      </td>
                      <td>
                        {data(o.prazoPrometido)}
                        {o.atrasada && (
                          <span className="otica-selo-atraso">
                            <AlertTriangle aria-hidden="true" /> Atrasada há {o.diasAtraso}{" "}
                            {o.diasAtraso === 1 ? "dia" : "dias"}
                          </span>
                        )}
                      </td>
                      <td className={o.etapa?.parada ? "otica-parada" : ""}>
                        {o.etapa?.texto ?? "—"}
                        {o.aviso && (
                          <div className="grupo-ajuda">
                            {o.aviso.enviado ? "Cliente avisado" : "Aviso pendente"}: {o.aviso.motivo}
                          </div>
                        )}
                      </td>
                      {resumo.permissoes.os && (
                        <td>
                          {seguinte ? (
                            <button
                              type="button"
                              className="plat-botao sec peq"
                              disabled={acao.ocupado}
                              onClick={() =>
                                void acao
                                  .executar(
                                    () => api.otica.os.avancar.mutate({ id: o.id, para: seguinte }),
                                    `${o.protocolo}: ${ETAPA[seguinte]}.`,
                                  )
                                  .then((ok) => ok && ordens.recarregar())
                              }
                            >
                              <ArrowRight aria-hidden="true" /> {ETAPA[seguinte]}
                            </button>
                          ) : (
                            "—"
                          )}
                          <AcoesOs os={o} resumo={resumo} aoMudar={ordens.recarregar} />
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {resumo.permissoes.os && (
        <form className="grupo-cartao grupo-form" onSubmit={abrir} aria-labelledby="titulo-nova-os">
          <h2 id="titulo-nova-os" className="inteiro">
            Abrir OS de laboratório
          </h2>
          {vendas.dados && elegiveis.length === 0 ? (
            <Vazio>Nenhuma venda com lentes disponível para abrir OS.</Vazio>
          ) : (
            <>
              <label className="inteiro">
                Venda
                <select name="venda" required value={venda} onChange={(e) => setVendaSel(e.target.value)}>
                  {elegiveis.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.numero} · {nomeLoja(v.lojaId)} · {cliente(v.pessoaId)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Laboratório
                <select value={labSel} onChange={(e) => setLabSel(e.target.value)}>
                  {resumo.laboratorios.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nome}
                    </option>
                  ))}
                  <option value="">Outro (digitar)</option>
                </select>
              </label>
              {!labSel && (
                <label>
                  Nome do laboratório
                  <input name="laboratorio" required minLength={2} maxLength={120} />
                </label>
              )}
              <label>
                Prazo prometido ao cliente
                <input
                  name="prazo"
                  type="date"
                  required={!labSel}
                  min={resumo.hoje}
                  key={sugestao.dados?.data ?? "sem"}
                />
                {sugestao.dados && (
                  <span className="grupo-ajuda">
                    Vazio = {data(sugestao.dados.data)} ({sugestao.dados.diasUteis} dias úteis, lente{" "}
                    {sugestao.dados.tipoLente === "multifocal"
                      ? "multifocal: exige receita com adição, altura e DNP"
                      : "monofocal"}
                    ).
                  </span>
                )}
              </label>
              <label>
                Aro horizontal (mm)
                <input name="aroH" type="number" required min={30} max={80} step={0.5} />
              </label>
              <label>
                Aro vertical (mm)
                <input name="aroV" type="number" required min={15} max={70} step={0.5} />
              </label>
              <label>
                Ponte (mm)
                <input name="ponte" type="number" required min={10} max={30} step={0.5} />
              </label>
              <label>
                Diagonal maior (mm)
                <input name="diagonal" type="number" required min={30} max={90} step={0.5} />
              </label>
              {resumo.permissoes.receitaLer && (
                <label className="inteiro">
                  Código da receita (opcional, aba Receitas)
                  <input name="receita" pattern={UUID} autoComplete="off" />
                </label>
              )}
              <label className="inteiro">
                Observação ao laboratório (não escreva a receita aqui)
                <input name="observacao" maxLength={500} />
              </label>
              <div className="inteiro">
                <button type="submit" className="plat-botao" disabled={acao.ocupado}>
                  Abrir OS
                </button>
              </div>
            </>
          )}
        </form>
      )}
      <Laboratorios resumo={resumo} aoSalvar={aoMudar} />
    </div>
  );
}

// ---------- Recompra ----------

function Recompra({ resumo }: { resumo: Resumo }) {
  return (
    <div className="otica-grade">
      <RecompraPreditiva resumo={resumo} />
      <ReguaRecompra resumo={resumo} />
    </div>
  );
}

function ReguaRecompra({ resumo }: { resumo: Resumo }) {
  const [loja, setLoja] = useState("");
  const [meses, setMeses] = useState(12);
  const [dias, setDias] = useState(30);
  const lista = useCarregar(
    async () =>
      api.otica.recompra.listar.query({
        lojaId: loja || undefined,
        mesesSemCompra: meses,
        diasAntecedencia: dias,
      }),
    [loja, meses, dias],
  );
  const nomeLoja = (id: string) => resumo.lojas.find((l) => l.id === id)?.nome ?? "—";
  return (
    <div className="grupo-cartao">
      <div className="grupo-topo">
        <h2>Régua de recompra</h2>
        <div className="grupo-acoes">
          <SeletorLoja resumo={resumo} valor={loja} mudar={setLoja} todas />
          <label>
            Sem compra há (meses)
            <input
              type="number"
              min={1}
              max={60}
              value={meses}
              onChange={(e) => setMeses(Math.max(1, Number(e.target.value) || 1))}
            />
          </label>
          <label>
            Receita vencendo em (dias)
            <input
              type="number"
              min={0}
              max={365}
              value={dias}
              onChange={(e) => setDias(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
        </div>
      </div>
      <p className="grupo-ajuda">
        Lembretes da própria ótica. A lista não mostra valores de receita. Lembrete pela receita só para quem autorizou
        (consentimento de lembrete de saúde visual); por tempo sem compra, só com base para ofertas da própria empresa.
        Antes de contatar, respeite o limite de contatos do grupo (4 em 30 dias, 48 h entre contatos).
      </p>
      {lista.dados && lista.dados.bloqueadosSemConsentimento > 0 && (
        <p className="grupo-aviso" role="note">
          {lista.dados.bloqueadosSemConsentimento} cliente(s) ficaram de fora por falta de consentimento registrado.
        </p>
      )}
      {lista.erro ? (
        <Erro mensagem={lista.erro} tentar={lista.recarregar} />
      ) : !lista.dados ? (
        <Carregando texto="Calculando lembretes…" />
      ) : lista.dados.itens.length === 0 ? (
        <Vazio>Nenhum cliente para lembrar com estes critérios.</Vazio>
      ) : (
        <div className="otica-tabela-rolagem">
          <table className="otica-tabela">
            <caption className="so-leitor">Clientes para lembrete de recompra</caption>
            <thead>
              <tr>
                <th scope="col">Cliente</th>
                <th scope="col">Loja</th>
                <th scope="col">Motivo</th>
                <th scope="col">Vencimento</th>
              </tr>
            </thead>
            <tbody>
              {lista.dados.itens.map((l) => (
                <tr key={`${l.pessoaId}-${l.motivo}`}>
                  <td title={l.pessoaId}>{cliente(l.pessoaId)}</td>
                  <td>{nomeLoja(l.lojaId)}</td>
                  <td>
                    <span className={`otica-status ${l.motivo}`}>{MOTIVO[l.motivo]}</span>
                  </td>
                  <td>{data(l.dataVencimento)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------- Receitas (só com permissão específica) ----------

type ValoresOlho = Partial<Record<"esferico" | "cilindrico" | "eixo" | "adicao" | "dnp" | "altura", number | null>>;
function Olho({ titulo, prefixo, valores = {} }: { titulo: string; prefixo: string; valores?: ValoresOlho }) {
  const v = (k: keyof ValoresOlho, padrao?: number) => valores[k] ?? padrao;
  return (
    <fieldset>
      <legend>{titulo}</legend>
      <label>
        Esférico
        <input
          name={`${prefixo}-esferico`}
          type="number"
          required
          min={-30}
          max={30}
          step={0.25}
          defaultValue={v("esferico")}
        />
      </label>
      <label>
        Cilíndrico
        <input
          name={`${prefixo}-cilindrico`}
          type="number"
          required
          min={-10}
          max={10}
          step={0.25}
          defaultValue={v("cilindrico", 0)}
        />
      </label>
      <label>
        Eixo (°)
        <input name={`${prefixo}-eixo`} type="number" required min={0} max={180} step={1} defaultValue={v("eixo", 0)} />
      </label>
      <label>
        Adição (opcional)
        <input name={`${prefixo}-adicao`} type="number" min={0} max={4} step={0.25} defaultValue={v("adicao")} />
      </label>
      <label>
        DNP (mm)
        <input name={`${prefixo}-dnp`} type="number" required min={20} max={45} step={0.5} defaultValue={v("dnp")} />
      </label>
      <label>
        Altura (mm, opcional)
        <input name={`${prefixo}-altura`} type="number" min={10} max={40} step={0.5} defaultValue={v("altura")} />
      </label>
    </fieldset>
  );
}
function lerOlho(f: FormData, prefixo: string) {
  const opcional = (n: string) => (texto(f, `${prefixo}-${n}`) ? numero(f, `${prefixo}-${n}`) : null);
  return {
    esferico: numero(f, `${prefixo}-esferico`),
    cilindrico: numero(f, `${prefixo}-cilindrico`),
    eixo: numero(f, `${prefixo}-eixo`),
    adicao: opcional("adicao"),
    dnp: numero(f, `${prefixo}-dnp`),
    altura: opcional("altura"),
  };
}
const grau = (v: number | null) => (v === null ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(2).replace(".", ",")}`);

function Receitas({ resumo }: { resumo: Resumo }) {
  const [rascunho, setRascunho] = useState<{ r: Rascunho; pessoaId: string; vez: number } | null>(null);
  const [pessoaForm, setPessoaForm] = useState("");
  const [calculo, setCalculo] = useState<Parameters<typeof api.otica.calculos.receita.query>[0] | null>(null);
  const recalcular = (form: HTMLFormElement) => {
    const f = new FormData(form);
    const ok = ["od", "oe"].every((o) => ["esferico", "cilindrico", "eixo"].every((c) => texto(f, `${o}-${c}`) !== ""));
    if (!ok) return setCalculo(null);
    const olho = (o: string) => {
      const l = lerOlho(f, o);
      return { ...l, dnp: texto(f, `${o}-dnp`) ? l.dnp : undefined };
    };
    const medidas =
      texto(f, "m-aro") && texto(f, "m-ponte") && texto(f, "m-diagonal")
        ? {
            aroHorizontalMm: numero(f, "m-aro"),
            ponteMm: numero(f, "m-ponte"),
            diagonalMaiorMm: numero(f, "m-diagonal"),
          }
        : undefined;
    setCalculo({ olhoDireito: olho("od"), olhoEsquerdo: olho("oe"), medidas });
  };
  const [pessoa, setPessoa] = useState("");
  const [receitas, setReceitas] = useState<Receita[] | null>(null);
  const clienteConsulta = useRef("");
  const consulta = useAcao();
  const gravacao = useAcao();
  const consultar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await consulta.executar(async () => {
      const solicitado = pessoa;
      const resultado = await api.otica.receitas.daPessoa.query({ pessoaId: solicitado });
      if (clienteConsulta.current === solicitado) setReceitas(resultado);
    }, "Consulta registrada na trilha de acesso.");
  };
  const gravar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const form = e.currentTarget;
    const ok = await gravacao.executar(
      () => {
        if (rascunho && texto(f, "pessoa") !== rascunho.pessoaId)
          throw Error("A leitura pertence a outro cliente. Refaça a leitura para o cadastro selecionado.");
        return api.otica.receitas.gravar.mutate({
          pessoaId: texto(f, "pessoa"),
          lojaId: texto(f, "loja"),
          dataExame: texto(f, "exame"),
          validade: texto(f, "validade") || undefined,
          profissional: { nome: texto(f, "profissional"), registro: texto(f, "registro") },
          olhoDireito: lerOlho(f, "od"),
          olhoEsquerdo: lerOlho(f, "oe"),
          observacao: texto(f, "observacao") || undefined,
          // Valores vindos da leitura da foto: a receita só vale depois da conferência do optometrista.
          origem: rascunho ? "foto_ia" : "digitada",
        });
      },
      rascunho
        ? "Receita gravada como lida pela foto: só vale depois da conferência do optometrista."
        : "Receita gravada. Validade padrão de um ano quando não informada.",
    );
    if (ok) {
      form.reset();
      setRascunho(null);
      setPessoaForm("");
      setCalculo(null);
    }
  };
  return (
    <div className="otica-grade">
      <p className="grupo-aviso otica-saude" role="note">
        <ShieldCheck size={16} aria-hidden="true" /> Receita é dado de saúde (LGPD art. 11). Fica só neste módulo, não
        vai para o Cliente 360, o grafo nem os agentes de IA, e cada consulta ou gravação fica registrada com o seu
        usuário.
      </p>
      {resumo.permissoes.receitaLer && (
        <div className="grupo-cartao">
          <h2>Consultar receitas de um cliente</h2>
          <form className="grupo-acoes" onSubmit={consultar}>
            <BuscaPessoa
              nome="clienteConsulta"
              rotulo="Cliente da consulta"
              valor={pessoa}
              aoMudar={(id) => {
                setPessoa(id);
                clienteConsulta.current = id;
                setReceitas(null);
              }}
              obrigatorio
            />
            <button type="submit" className="plat-botao" disabled={consulta.ocupado}>
              <Glasses aria-hidden="true" /> Consultar
            </button>
          </form>
          {consulta.avisos}
          {receitas && receitas.length === 0 && <Vazio>Nenhuma receita deste cliente nesta ótica.</Vazio>}
          {receitas && receitas.length > 0 && (
            <div className="otica-tabela-rolagem">
              <table className="otica-tabela">
                <caption className="so-leitor">Receitas do cliente</caption>
                <thead>
                  <tr>
                    <th scope="col">Exame / validade</th>
                    <th scope="col">Olho</th>
                    <th scope="col">Esf.</th>
                    <th scope="col">Cil.</th>
                    <th scope="col">Eixo</th>
                    <th scope="col">Adição</th>
                    <th scope="col">DNP</th>
                    <th scope="col">Altura</th>
                  </tr>
                </thead>
                <tbody>
                  {receitas.flatMap((r) =>
                    (
                      [
                        ["OD", r.olhoDireito],
                        ["OE", r.olhoEsquerdo],
                      ] as const
                    ).map(([lado, o], i) => (
                      <tr key={`${r.id}-${lado}`}>
                        {i === 0 && (
                          <td rowSpan={2}>
                            {data(r.dataExame)} → {data(r.validade)}
                            <div className="grupo-ajuda">
                              {r.profissional.nome} · {r.profissional.registro}
                            </div>
                            <div className="grupo-ajuda num">Código {r.id}</div>
                            {r.origem === "foto_ia" && !r.conferidaEm && (
                              <div className="grupo-ajuda">
                                <strong>Lida pela foto · aguarda conferência do optometrista</strong>
                                {resumo.permissoes.receitaConferir && (
                                  <button
                                    type="button"
                                    className="plat-botao secundario"
                                    disabled={consulta.ocupado}
                                    onClick={() =>
                                      consulta.executar(async () => {
                                        await api.otica.receitas.conferir.mutate({ id: r.id });
                                        setReceitas(await api.otica.receitas.daPessoa.query({ pessoaId: pessoa }));
                                      }, "Receita conferida: agora vale para OS e laboratório.")
                                    }
                                  >
                                    Conferir receita
                                  </button>
                                )}
                              </div>
                            )}
                            {r.origem === "foto_ia" && r.conferidaEm && (
                              <div className="grupo-ajuda">Lida pela foto · conferida em {data(r.conferidaEm)}</div>
                            )}
                          </td>
                        )}
                        <th scope="row">{lado}</th>
                        <td className="num">{grau(o.esferico)}</td>
                        <td className="num">{grau(o.cilindrico)}</td>
                        <td className="num">{o.eixo}°</td>
                        <td className="num">{grau(o.adicao)}</td>
                        <td className="num">{o.dnp}</td>
                        <td className="num">{o.altura ?? "—"}</td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {resumo.permissoes.receitaGravar && (
        <LerReceita
          resumo={resumo}
          aoLer={(r, pessoaId) => {
            setPessoaForm(pessoaId);
            setRascunho((a) => ({ r, pessoaId, vez: (a?.vez ?? 0) + 1 }));
          }}
        />
      )}
      {resumo.permissoes.receitaGravar && (
        <form
          key={rascunho?.vez ?? 0}
          className="grupo-cartao grupo-form"
          onSubmit={gravar}
          onChange={(e) => recalcular(e.currentTarget)}
          aria-labelledby="titulo-receita"
        >
          <h2 id="titulo-receita" className="inteiro">
            {rascunho ? "Conferir e gravar a receita lida" : "Registrar receita"}
          </h2>
          {rascunho && <ConferenciaRascunho rascunho={rascunho.r} />}
          <BuscaPessoa
            nome="pessoa"
            rotulo="Cliente da receita"
            obrigatorio
            valor={pessoaForm}
            aoMudar={setPessoaForm}
          />
          <label>
            Loja
            <select name="loja" required>
              {resumo.lojas.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Data do exame
            <input
              name="exame"
              type="date"
              required
              max={resumo.hoje}
              defaultValue={rascunho?.r.dataExame ?? undefined}
            />
          </label>
          <label>
            Validade (padrão: 1 ano)
            <input name="validade" type="date" defaultValue={rascunho?.r.validade ?? undefined} />
          </label>
          <label>
            Profissional
            <input
              name="profissional"
              required
              minLength={3}
              maxLength={120}
              defaultValue={rascunho?.r.profissional.nome ?? undefined}
            />
          </label>
          <label>
            Registro profissional
            <input
              name="registro"
              required
              minLength={3}
              maxLength={40}
              defaultValue={rascunho?.r.profissional.registro ?? undefined}
            />
          </label>
          <Olho titulo="Olho direito (OD)" prefixo="od" valores={rascunho?.r.olhoDireito} />
          <Olho titulo="Olho esquerdo (OE)" prefixo="oe" valores={rascunho?.r.olhoEsquerdo} />
          <fieldset>
            <legend>Medidas da armação (só para os cálculos; não são gravadas)</legend>
            <label>
              Aro horizontal (mm)
              <input name="m-aro" type="number" min={30} max={80} step={0.5} />
            </label>
            <label>
              Ponte (mm)
              <input name="m-ponte" type="number" min={10} max={30} step={0.5} />
            </label>
            <label>
              Diagonal maior (mm)
              <input name="m-diagonal" type="number" min={30} max={90} step={0.5} />
            </label>
          </fieldset>
          <CalculosReceita entrada={calculo} />
          <ConsentimentoLembrete key={pessoaForm} pessoaId={pessoaForm} />
          <label className="inteiro">
            Observação (opcional)
            <input name="observacao" maxLength={500} />
          </label>
          <div className="inteiro">
            {gravacao.avisos}
            <button type="submit" className="plat-botao" disabled={gravacao.ocupado}>
              Gravar receita
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

type CaixaOtica = Awaited<ReturnType<typeof api.otica.caixa.listar.query>>[number];
/**
 * Caixa por loja com fechamento cego: abre com o troco, informa só o dinheiro contado e o esperado sai das vendas
 * pagas gravadas no turno. NFC-e: a emissão fica com o módulo fiscal; esta tela não mostra autorização da SEFAZ.
 */
function CaixaLoja({ resumo }: { resumo: Resumo }) {
  const [lojaId, setLojaId] = useState(resumo.lojas[0]?.id ?? "");
  const [caixas, setCaixas] = useState<CaixaOtica[] | null>(null);
  const acao = useAcao();
  const carregar = async (id = lojaId) => setCaixas(id ? await api.otica.caixa.listar.query({ lojaId: id }) : []);
  const aberto = caixas?.find((c) => c.status === "aberto");
  const abrir = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await acao.executar(async () => {
      await api.otica.caixa.abrir.mutate({ lojaId, saldoAberturaCentavos: Math.round(numero(f, "troco") * 100) });
      await carregar();
    }, "Caixa aberto.");
  };
  const fechar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!aberto) return;
    const f = new FormData(e.currentTarget);
    await acao.executar(async () => {
      await api.otica.caixa.fechar.mutate({
        caixaId: aberto.id,
        dinheiroContadoCentavos: Math.round(numero(f, "contado") * 100),
        observacao: texto(f, "obs") || undefined,
      });
      await carregar();
    }, "Caixa fechado: confira o resultado abaixo.");
  };
  if (!resumo.lojas.length) return <Vazio>Cadastre as lojas na aba Estoque por loja para usar o caixa.</Vazio>;
  return (
    <section className="otica-painel" aria-labelledby="aba-otica-nfce_caixa">
      <div className="grupo-cartao">
        <h2>Caixa da loja (fechamento cego)</h2>
        <p className="grupo-ajuda">
          O operador informa só o dinheiro contado na gaveta. O esperado é calculado das vendas pagas gravadas nesta
          loja durante o turno. NFC-e: emitida pelo módulo fiscal; sem a chave do provedor, a venda não aparece como
          autorizada.
        </p>
        <div className="grupo-acoes">
          <label>
            Loja
            <select
              value={lojaId}
              onChange={(e) => {
                setLojaId(e.target.value);
                void carregar(e.target.value);
              }}
            >
              {resumo.lojas.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nome}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="plat-botao secundario" onClick={() => void carregar()}>
            Ver caixas
          </button>
        </div>
        {acao.avisos}
        {caixas && !aberto && (
          <form className="grupo-acoes" onSubmit={abrir}>
            <label>
              Troco de abertura (R$)
              <input name="troco" type="number" min={0} step={0.01} required />
            </label>
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Abrir caixa
            </button>
          </form>
        )}
        {aberto && (
          <form className="grupo-acoes" onSubmit={fechar}>
            <span>Caixa aberto em {new Date(aberto.abertoEm).toLocaleString("pt-BR")}</span>
            <label>
              Dinheiro contado na gaveta (R$)
              <input name="contado" type="number" min={0} step={0.01} required />
            </label>
            <label>
              Observação
              <input name="obs" maxLength={500} />
            </label>
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Fechar caixa
            </button>
          </form>
        )}
        {caixas?.filter((c) => c.fechamento).length === 0 && <Vazio>Nenhum caixa fechado nesta loja.</Vazio>}
        {caixas
          ?.filter((c) => c.fechamento)
          .map((c) => (
            <div key={c.id} className="grupo-ajuda">
              {new Date(c.fechamento!.fechadoEm).toLocaleString("pt-BR")}: esperado na gaveta{" "}
              {reais(c.fechamento!.esperado.dinheiroNaGaveta)}, contado {reais(c.fechamento!.dinheiroContadoCentavos)} (
              {c.fechamento!.situacao}
              {c.fechamento!.diferencaCentavos ? ` de ${reais(Math.abs(c.fechamento!.diferencaCentavos))}` : ""}) ·{" "}
              {c.fechamento!.vendasConsideradas} venda(s), total {reais(c.fechamento!.esperado.totalVendas)}
            </div>
          ))}
      </div>
    </section>
  );
}

type AnaliseCrediario = Awaited<ReturnType<typeof api.otica.crediario.analisar.query>>;
const DECISAO_CREDIARIO: Record<AnaliseCrediario["decisao"], string> = {
  aprovado: "Aprovado",
  aprovado_com_entrada: "Aprovado com entrada",
  analise_manual: "Análise manual do gerente",
  reprovado: "Reprovado",
};
/** Crediário: análise pelo histórico gravado na ótica e, com consentimento, pelo birô da Consulta CPF. */
function CrediarioAnalise() {
  const [resultado, setResultado] = useState<AnaliseCrediario | null>(null);
  const acao = useAcao();
  const analisar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const reaisEmCentavos = (nome: string) => Math.round(numero(f, nome) * 100);
    await acao.executar(async () => {
      setResultado(
        await api.otica.crediario.analisar.query({
          pessoaId: texto(f, "pessoa"),
          valorCentavos: reaisEmCentavos("valor"),
          entradaCentavos: texto(f, "entrada") ? reaisEmCentavos("entrada") : 0,
          parcelas: numero(f, "parcelas"),
          rendaMensalCentavos: texto(f, "renda") ? reaisEmCentavos("renda") : undefined,
        }),
      );
    }, "Análise feita com o histórico gravado.");
  };
  return (
    <section className="otica-painel" aria-labelledby="aba-otica-crediario">
      <div className="grupo-cartao">
        <h2>Crediário: análise de crédito</h2>
        <p className="grupo-ajuda">
          Usa as compras e as parcelas do crediário gravadas nesta ótica (pagas em dia, com atraso e vencidas). Com birô
          ligado e consentimento de análise de crédito da pessoa, o resumo do birô entra junto. Regra explícita, sem
          score informado à mão.
        </p>
        <form className="grupo-form" onSubmit={analisar}>
          <BuscaPessoa nome="pessoa" rotulo="Cliente" obrigatorio />
          <label>
            Valor da venda (R$)
            <input name="valor" type="number" min={1} step={0.01} required />
          </label>
          <label>
            Entrada (R$, opcional)
            <input name="entrada" type="number" min={0} step={0.01} />
          </label>
          <label>
            Parcelas
            <input name="parcelas" type="number" min={1} max={36} defaultValue={3} required />
          </label>
          <label>
            Renda mensal declarada (R$, opcional)
            <input name="renda" type="number" min={1} step={0.01} />
          </label>
          <div className="inteiro">
            {acao.avisos}
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Analisar
            </button>
          </div>
        </form>
        {resultado && (
          <div role="status">
            <h3>
              {DECISAO_CREDIARIO[resultado.decisao]}
              {resultado.entradaMinimaCentavos !== null &&
                ` · entrada mínima ${reais(resultado.entradaMinimaCentavos)}`}
            </h3>
            <p className="grupo-ajuda">
              Fonte: {resultado.origem === "historico_e_biro" ? "histórico da ótica + birô" : "só o histórico da ótica"}
              {" · "}
              {resultado.simulacao.parcelas}x de {reais(resultado.simulacao.parcelaCentavos)}
            </p>
            <ul>
              {resultado.motivos.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

function PaineisAvancadosOtica({ aba, resumo }: { aba: Aba; resumo: Resumo }) {
  return (
    <>
      {aba === "demonstracao" && (
        <section className="otica-painel" aria-labelledby="aba-otica-demonstracao">
          <div style={{ background: "#f8fafc", padding: 20, borderRadius: 12, border: "1px solid #cbd5e1" }}>
            <h3 style={{ margin: "0 0 8px 0", color: "#0f172a" }}>🔬 Simulador Óptico e Comparador de Lentes</h3>
            <p style={{ fontSize: 14, color: "#64748b", margin: 0 }}>
              Comparativo físico de espessura de borda, peso específico e dispersão cromática (Número Abbe) para índices
              de refração 1.50 a 1.74 e tratamentos de alta performance.
            </p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 14,
                marginTop: 16,
              }}
            >
              <div style={{ background: "#fff", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontWeight: 700, color: "#0f172a" }}>Resina CR-39 1.50 Convencional</div>
                <div style={{ fontSize: 13, color: "#64748b" }}>Abbe: 58 | Densidade: 1.32 g/cm³</div>
                <div style={{ fontSize: 13, margin: "6px 0", color: "#b91c1c" }}>
                  Espessura Borda (-5.00D): 6.8 mm (Base 100%)
                </div>
                <div style={{ fontSize: 12, color: "#475569" }}>
                  Indicada apenas para graus baixos (até 2.00 dioptrias).
                </div>
              </div>
              <div style={{ background: "#fff", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontWeight: 700, color: "#0f172a" }}>Policarbonato Airwear 1.59 Antichoque</div>
                <div style={{ fontSize: 13, color: "#64748b" }}>Abbe: 30 | Densidade: 1.20 g/cm³ (Leve)</div>
                <div style={{ fontSize: 13, margin: "6px 0", color: "#2563eb" }}>
                  Espessura Borda (-5.00D): 5.1 mm (-25%)
                </div>
                <div style={{ fontSize: 12, color: "#475569" }}>
                  Máxima resistência ao impacto, ideal para crianças e esportes.
                </div>
              </div>
              <div style={{ background: "#fff", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontWeight: 700, color: "#0f172a" }}>Alto Índice Slim 1.67</div>
                <div style={{ fontSize: 13, color: "#64748b" }}>Abbe: 32 | Densidade: 1.35 g/cm³</div>
                <div style={{ fontSize: 13, margin: "6px 0", color: "#059669" }}>
                  Espessura Borda (-5.00D): 4.2 mm (-38%)
                </div>
                <div style={{ fontSize: 12, color: "#475569" }}>
                  Recomendada para graus moderados a altos (3.00 a 6.00D).
                </div>
              </div>
              <div style={{ background: "#fff", padding: 14, borderRadius: 8, border: "2px solid #0284c7" }}>
                <span
                  style={{
                    fontSize: 11,
                    background: "#0284c7",
                    color: "#fff",
                    padding: "2px 6px",
                    borderRadius: 4,
                    fontWeight: 700,
                  }}
                >
                  ULTRAFINA
                </span>
                <div style={{ fontWeight: 700, color: "#0f172a", marginTop: 4 }}>Ultra Alto Índice Ultra Slim 1.74</div>
                <div style={{ fontSize: 13, color: "#64748b" }}>Abbe: 33 | Densidade: 1.47 g/cm³</div>
                <div style={{ fontSize: 13, margin: "6px 0", color: "#0284c7", fontWeight: 700 }}>
                  Espessura Borda (-5.00D): 3.4 mm (-50%)
                </div>
                <div style={{ fontSize: 12, color: "#475569" }}>
                  Metade da espessura convencional, recomendada para alta miopia.
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {aba === "crediario" && <CrediarioAnalise />}

      {aba === "nfce_caixa" && <CaixaLoja resumo={resumo} />}
    </>
  );
}
