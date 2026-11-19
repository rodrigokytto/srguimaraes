import { useCallback, useEffect, useState } from "react";
import {
  type CredenciamentoResolve,
  type FaixaHorario,
  type ItemCatalogoResolve,
  type OrdemResolve,
  ROTULO_FAIXA,
  ROTULO_STATUS_RESOLVE,
  reaisCentavos,
  resolveEquipe,
  type StatusOrdemResolve,
  type TecnicoResolve,
} from "../lib/resolveApi";

type Aba = "ordens" | "catalogo" | "tecnicos" | "credenciamentos";
const PROXIMO: Partial<Record<StatusOrdemResolve, StatusOrdemResolve>> = {
  agendada: "a_caminho",
  a_caminho: "em_execucao",
  em_execucao: "concluida",
};
const centavos = (texto: string) => {
  const n = Number(texto.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && texto.trim() ? Math.round(n * 100) : null;
};

/** Central da Resolve com dados gravados no servidor: ordens, agenda, cobrança, catálogo, técnicos e parceiros. */
export default function PainelResolveEquipe({ abaInicial = "ordens" }: { abaInicial?: Aba }) {
  const [aba, setAba] = useState<Aba>(abaInicial);
  const [erro, setErro] = useState<string | null>(null);
  const [ordens, setOrdens] = useState<OrdemResolve[]>([]);
  const [filtro, setFiltro] = useState<StatusOrdemResolve | "">("");
  const [catalogo, setCatalogo] = useState<ItemCatalogoResolve[]>([]);
  const [tecnicos, setTecnicos] = useState<TecnicoResolve[]>([]);
  const [pedidos, setPedidos] = useState<CredenciamentoResolve[]>([]);
  const [aberta, setAberta] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      const [o, c, t, p] = await Promise.all([
        resolveEquipe.ordens(filtro || undefined),
        resolveEquipe.catalogo(),
        resolveEquipe.tecnicos(),
        resolveEquipe.credenciamentos(),
      ]);
      setOrdens(o.ordens);
      setCatalogo(c.itens);
      setTecnicos(t.tecnicos);
      setPedidos(p.pedidos);
    } catch (e) {
      setErro((e as Error).message);
    }
  }, [filtro]);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const agir = async (fn: () => Promise<unknown>) => {
    setErro(null);
    try {
      await fn();
      await carregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  };

  const botao: React.CSSProperties = {
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    background: "#fff",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 13,
  };
  const ativo = (a: Aba): React.CSSProperties => ({
    ...botao,
    background: aba === a ? "#0f172a" : "#fff",
    color: aba === a ? "#fff" : "#0f172a",
  });

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        <button type="button" style={ativo("ordens")} onClick={() => setAba("ordens")}>
          Ordens ({ordens.length})
        </button>
        <button type="button" style={ativo("catalogo")} onClick={() => setAba("catalogo")}>
          Catálogo e preços ({catalogo.length})
        </button>
        <button type="button" style={ativo("tecnicos")} onClick={() => setAba("tecnicos")}>
          Técnicos ({tecnicos.length})
        </button>
        <button type="button" style={ativo("credenciamentos")} onClick={() => setAba("credenciamentos")}>
          Credenciamento de parceiros ({pedidos.filter((p) => p.status === "em_analise").length})
        </button>
      </div>
      {erro && (
        <p role="alert" style={{ color: "#b91c1c", fontWeight: 700 }}>
          {erro}
        </p>
      )}

      {aba === "ordens" && (
        <div>
          <select value={filtro} onChange={(e) => setFiltro(e.target.value as StatusOrdemResolve | "")} style={botao}>
            <option value="">Todos os status</option>
            {Object.entries(ROTULO_STATUS_RESOLVE).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          {ordens.length === 0 && <p>Nenhuma ordem registrada ainda. Os pedidos da loja aparecem aqui.</p>}
          {ordens.map((o) => (
            <div
              key={o.protocolo}
              style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, marginTop: 10 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                <strong>
                  {o.protocolo} · {ROTULO_STATUS_RESOLVE[o.status]}
                </strong>
                <span>
                  {o.cliente.nome} · {o.cliente.bairro} ·{" "}
                  {o.valorCombinadoCentavos !== null
                    ? reaisCentavos(o.valorCombinadoCentavos)
                    : `estimativa ${reaisCentavos(o.estimativaCentavos)}`}
                </span>
              </div>
              <p style={{ margin: "6px 0", fontSize: 13 }}>
                {o.itens
                  .map((i) => `${i.nome} x${i.quantidade}${i.precoUnitarioCentavos === null ? " (a orçar)" : ""}`)
                  .join(" · ")}
              </p>
              {o.agendamento && (
                <p style={{ margin: "6px 0", fontSize: 13 }}>
                  {o.agendamento.data} · {ROTULO_FAIXA[o.agendamento.faixa]} · {o.agendamento.tecnicoNome}
                  {o.agendamento.viatura ? ` · ${o.agendamento.viatura}` : ""}
                </p>
              )}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  type="button"
                  style={botao}
                  onClick={() => setAberta(aberta === o.protocolo ? null : o.protocolo)}
                >
                  {aberta === o.protocolo ? "Fechar" : "Detalhes e ações"}
                </button>
                {PROXIMO[o.status] && (
                  <button
                    type="button"
                    style={botao}
                    onClick={() =>
                      agir(() => resolveEquipe.status(o.protocolo, PROXIMO[o.status] as StatusOrdemResolve))
                    }
                  >
                    Marcar: {ROTULO_STATUS_RESOLVE[PROXIMO[o.status] as StatusOrdemResolve]}
                  </button>
                )}
                {!["concluida", "cancelada"].includes(o.status) && (
                  <button
                    type="button"
                    style={botao}
                    onClick={() => {
                      const motivo = window.prompt("Motivo do cancelamento");
                      if (motivo) void agir(() => resolveEquipe.status(o.protocolo, "cancelada", motivo));
                    }}
                  >
                    Cancelar
                  </button>
                )}
              </div>
              {aberta === o.protocolo && <AcoesOrdem ordem={o} tecnicos={tecnicos} agir={agir} botao={botao} />}
            </div>
          ))}
        </div>
      )}

      {aba === "catalogo" && <Catalogo itens={catalogo} agir={agir} botao={botao} />}
      {aba === "tecnicos" && <Tecnicos tecnicos={tecnicos} agir={agir} botao={botao} />}
      {aba === "credenciamentos" && (
        <div>
          {pedidos.length === 0 && <p>Nenhum pedido de credenciamento.</p>}
          {pedidos.map((p) => (
            <div key={p.id} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, marginTop: 10 }}>
              <strong>{p.nome}</strong> · {p.cidade} · {p.categorias.join(", ")} · {p.status.replace("_", " ")}
              {p.motivo ? ` (${p.motivo})` : ""}
              {p.status === "em_analise" && (
                <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                  <button type="button" style={botao} onClick={() => agir(() => resolveEquipe.decidir(p.id, true))}>
                    Aprovar (vira técnico parceiro)
                  </button>
                  <button
                    type="button"
                    style={botao}
                    onClick={() => {
                      const motivo = window.prompt("Motivo da recusa");
                      if (motivo) void agir(() => resolveEquipe.decidir(p.id, false, motivo));
                    }}
                  >
                    Recusar
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

type Agir = (fn: () => Promise<unknown>) => Promise<void>;

function AcoesOrdem({
  ordem,
  tecnicos,
  agir,
  botao,
}: {
  ordem: OrdemResolve;
  tecnicos: TecnicoResolve[];
  agir: Agir;
  botao: React.CSSProperties;
}) {
  const [data, setData] = useState(ordem.agendamento?.data ?? ordem.preferencia.data ?? "");
  const [faixa, setFaixa] = useState<FaixaHorario>(ordem.agendamento?.faixa ?? ordem.preferencia.faixa ?? "manha");
  const [tecnicoId, setTecnicoId] = useState(ordem.agendamento?.tecnicoId ?? "");
  const [viatura, setViatura] = useState(ordem.agendamento?.viatura ?? "");
  const [valor, setValor] = useState(
    ordem.valorCombinadoCentavos !== null ? String(ordem.valorCombinadoCentavos / 100).replace(".", ",") : "",
  );
  const [link, setLink] = useState(ordem.cobranca?.link ?? "");
  const [nota, setNota] = useState("");
  const podeAgendar = ["recebida", "agendada"].includes(ordem.status);
  return (
    <div style={{ marginTop: 10, display: "grid", gap: 8, fontSize: 13 }}>
      <div>
        Cliente: {ordem.cliente.nome} · {ordem.cliente.telefone} · {ordem.cliente.endereco}, {ordem.cliente.bairro} -{" "}
        {ordem.cliente.cidade}
        {ordem.observacao ? ` · Obs.: ${ordem.observacao}` : ""}
      </div>
      {podeAgendar && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} style={botao} />
          <select value={faixa} onChange={(e) => setFaixa(e.target.value as FaixaHorario)} style={botao}>
            {Object.entries(ROTULO_FAIXA).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select value={tecnicoId} onChange={(e) => setTecnicoId(e.target.value)} style={botao}>
            <option value="">Técnico…</option>
            {tecnicos
              .filter((t) => t.ativo)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome} ({t.tipo === "parceiro" ? "parceiro" : "equipe"})
                </option>
              ))}
          </select>
          <input
            placeholder="Viatura (opcional)"
            value={viatura}
            onChange={(e) => setViatura(e.target.value)}
            style={botao}
          />
          <input
            placeholder="Valor combinado R$"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            style={botao}
          />
          <button
            type="button"
            style={botao}
            disabled={!data || !tecnicoId}
            onClick={() =>
              agir(() =>
                resolveEquipe.agendar(ordem.protocolo, {
                  data,
                  faixa,
                  tecnicoId,
                  viatura: viatura || null,
                  valorCombinadoCentavos: centavos(valor),
                }),
              )
            }
          >
            Agendar
          </button>
        </div>
      )}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <input
          placeholder="Link de pagamento (Asaas, Mercado Pago…)"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          style={{ ...botao, flex: "1 1 280px" }}
        />
        <button
          type="button"
          style={botao}
          disabled={!link}
          onClick={() => agir(() => resolveEquipe.cobranca(ordem.protocolo, link))}
        >
          Registrar cobrança
        </button>
        {!ordem.pagamento && (
          <select
            style={botao}
            value=""
            onChange={(e) =>
              e.target.value && void agir(() => resolveEquipe.pagamento(ordem.protocolo, e.target.value))
            }
          >
            <option value="">Confirmar pagamento recebido…</option>
            <option value="pix">Pix</option>
            <option value="boleto">Boleto</option>
            <option value="cartao">Cartão</option>
            <option value="dinheiro">Dinheiro</option>
            <option value="transferencia">Transferência</option>
          </select>
        )}
        {ordem.pagamento && <span>Pago ({ordem.pagamento.forma})</span>}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <input
          placeholder="Nota interna"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          style={{ ...botao, flex: 1 }}
        />
        <button
          type="button"
          style={botao}
          disabled={!nota}
          onClick={() =>
            agir(async () => {
              await resolveEquipe.nota(ordem.protocolo, nota);
              setNota("");
            })
          }
        >
          Anotar
        </button>
      </div>
      <ol style={{ margin: 0, paddingLeft: 18, color: "#475569" }}>
        {ordem.historico.map((h) => (
          <li key={h.em + h.texto}>
            {new Date(h.em).toLocaleString("pt-BR")} · {h.texto}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Catalogo({ itens, agir, botao }: { itens: ItemCatalogoResolve[]; agir: Agir; botao: React.CSSProperties }) {
  const vazio = { codigo: "", nome: "", categoria: "", unidade: "un", preco: "", duracao: "60", garantia: "90" };
  const [f, setF] = useState(vazio);
  const preco = centavos(f.preco);
  return (
    <div>
      <p style={{ fontSize: 13, color: "#475569" }}>
        O preço que a loja mostra vem daqui. Serviço fora do catálogo entra na loja como "a orçar".
      </p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <input
          placeholder="Código (ex.: ELE-CHUVEIRO)"
          value={f.codigo}
          onChange={(e) => setF({ ...f, codigo: e.target.value.toUpperCase() })}
          style={botao}
        />
        <input placeholder="Nome" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} style={botao} />
        <input
          placeholder="Categoria"
          value={f.categoria}
          onChange={(e) => setF({ ...f, categoria: e.target.value })}
          style={botao}
        />
        <input
          placeholder="Preço R$"
          value={f.preco}
          onChange={(e) => setF({ ...f, preco: e.target.value })}
          style={botao}
        />
        <input
          placeholder="Minutos"
          value={f.duracao}
          onChange={(e) => setF({ ...f, duracao: e.target.value })}
          style={{ ...botao, width: 80 }}
        />
        <input
          placeholder="Garantia (dias)"
          value={f.garantia}
          onChange={(e) => setF({ ...f, garantia: e.target.value })}
          style={{ ...botao, width: 110 }}
        />
        <button
          type="button"
          style={botao}
          disabled={!f.codigo || !f.nome || !f.categoria || preco === null}
          onClick={() =>
            agir(async () => {
              await resolveEquipe.salvarItem({
                codigo: f.codigo,
                nome: f.nome,
                categoria: f.categoria,
                unidade: f.unidade,
                precoCentavos: preco ?? 0,
                duracaoMinutos: Number(f.duracao) || 60,
                garantiaDias: Number(f.garantia) || 0,
                ativo: true,
              });
              setF(vazio);
            })
          }
        >
          Salvar item
        </button>
      </div>
      <table style={{ width: "100%", marginTop: 12, fontSize: 13, borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ textAlign: "left" }}>
            <th>Código</th>
            <th>Serviço</th>
            <th>Categoria</th>
            <th>Preço</th>
            <th>Garantia</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {itens.map((i) => (
            <tr key={i.codigo} style={{ borderTop: "1px solid #e2e8f0", opacity: i.ativo ? 1 : 0.5 }}>
              <td>{i.codigo}</td>
              <td>{i.nome}</td>
              <td>{i.categoria}</td>
              <td>{reaisCentavos(i.precoCentavos)}</td>
              <td>{i.garantiaDias} dias</td>
              <td>
                <button
                  type="button"
                  style={botao}
                  onClick={() => agir(() => resolveEquipe.salvarItem({ ...i, ativo: !i.ativo }))}
                >
                  {i.ativo ? "Desativar" : "Ativar"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Tecnicos({ tecnicos, agir, botao }: { tecnicos: TecnicoResolve[]; agir: Agir; botao: React.CSSProperties }) {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [categorias, setCategorias] = useState("");
  return (
    <div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <input placeholder="Nome" value={nome} onChange={(e) => setNome(e.target.value)} style={botao} />
        <input
          placeholder="WhatsApp com DDD"
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
          style={botao}
        />
        <input
          placeholder="Categorias (vírgula)"
          value={categorias}
          onChange={(e) => setCategorias(e.target.value)}
          style={botao}
        />
        <button
          type="button"
          style={botao}
          disabled={!nome || !telefone || !categorias}
          onClick={() =>
            agir(async () => {
              await resolveEquipe.salvarTecnico({
                nome,
                telefone,
                categorias: categorias
                  .split(",")
                  .map((c) => c.trim())
                  .filter(Boolean),
                tipo: "proprio",
              });
              setNome("");
              setTelefone("");
              setCategorias("");
            })
          }
        >
          Cadastrar técnico
        </button>
      </div>
      {tecnicos.length === 0 && <p>Nenhum técnico cadastrado.</p>}
      <ul style={{ fontSize: 13 }}>
        {tecnicos.map((t) => (
          <li key={t.id}>
            {t.nome} · {t.categorias.join(", ")} · {t.tipo === "parceiro" ? "parceiro credenciado" : "equipe"} ·{" "}
            <button
              type="button"
              style={botao}
              onClick={() => agir(() => resolveEquipe.salvarTecnico({ ...t, ativo: !t.ativo }))}
            >
              {t.ativo ? "Desativar" : "Reativar"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
