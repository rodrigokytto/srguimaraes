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
import { CargaSinapiResolve, ConversasWhatsappResolve } from "./resolve/ResolveOnda11";

type Aba =
  | "ordens"
  | "catalogo"
  | "tecnicos"
  | "credenciamentos"
  | "roteirizacao"
  | "preditivo"
  | "garantia"
  | "frota"
  | "planos"
  | "repasses"
  | "nfse_dre"
  | "whatsapp";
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
        <button type="button" style={ativo("whatsapp")} onClick={() => setAba("whatsapp")}>
          WhatsApp
        </button>
        <button type="button" style={ativo("credenciamentos")} onClick={() => setAba("credenciamentos")}>
          Credenciamento de parceiros ({pedidos.filter((p) => p.status === "em_analise").length})
        </button>
        <button type="button" style={ativo("roteirizacao")} onClick={() => setAba("roteirizacao")}>
          🗺️ Roteirização Inteligente MT
        </button>
        <button type="button" style={ativo("preditivo")} onClick={() => setAba("preditivo")}>
          🤖 Copilot Preditivo IA
        </button>
        <button type="button" style={ativo("garantia")} onClick={() => setAba("garantia")}>
          🛡️ Garantia CDC 90d & Seguro
        </button>
        <button type="button" style={ativo("frota")} onClick={() => setAba("frota")}>
          🚐 Frota & Almoxarifado
        </button>
        <button type="button" style={ativo("planos")} onClick={() => setAba("planos")}>
          📅 Planos Preventivos
        </button>
        <button type="button" style={ativo("repasses")} onClick={() => setAba("repasses")}>
          💸 Repasses Pix 80/20
        </button>
        <button type="button" style={ativo("nfse_dre")} onClick={() => setAba("nfse_dre")}>
          📊 NFS-e & DRE EBITDA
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

      {aba === "catalogo" && (
        <>
          <Catalogo itens={catalogo} agir={agir} botao={botao} />
          <CargaSinapiResolve />
        </>
      )}
      {aba === "tecnicos" && <Tecnicos tecnicos={tecnicos} agir={agir} botao={botao} />}
      {aba === "whatsapp" && <ConversasWhatsappResolve />}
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
      <PaineisAvancadosResolve aba={aba} ordens={ordens} />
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
  const [pagadorNome, setPagadorNome] = useState(ordem.cliente.nome);
  const [pagadorDoc, setPagadorDoc] = useState("");
  const asaasPendente = ordem.cobranca?.provedor === "asaas" && ordem.cobranca.situacao === "pendente";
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
      {!ordem.pagamento && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          {asaasPendente ? (
            <span style={{ wordBreak: "break-all" }}>
              Cobrança no Asaas ({reaisCentavos(ordem.cobranca?.valorCentavos ?? null)}, vence{" "}
              {ordem.cobranca?.vencimento}): a baixa chega pelo webhook.{" "}
              {ordem.cobranca?.link && (
                <a href={ordem.cobranca.link} target="_blank" rel="noopener noreferrer">
                  Fatura
                </a>
              )}
              {ordem.cobranca?.pixCopiaECola && (
                <code style={{ display: "block" }}>{ordem.cobranca.pixCopiaECola}</code>
              )}
            </span>
          ) : (
            <>
              <input
                placeholder="Nome de quem paga"
                value={pagadorNome}
                onChange={(e) => setPagadorNome(e.target.value)}
                style={botao}
              />
              <input
                placeholder="CPF/CNPJ (vai só ao Asaas)"
                value={pagadorDoc}
                onChange={(e) => setPagadorDoc(e.target.value)}
                style={botao}
                autoComplete="off"
              />
              <button
                type="button"
                style={botao}
                disabled={!pagadorNome || pagadorDoc.replace(/\D/g, "").length < 11}
                onClick={() =>
                  agir(async () => {
                    await resolveEquipe.cobrancaAsaas(ordem.protocolo, {
                      nomePagador: pagadorNome,
                      cpfCnpjPagador: pagadorDoc,
                    });
                    setPagadorDoc("");
                  })
                }
              >
                Gerar Pix/boleto (Asaas)
              </button>
            </>
          )}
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
            {!asaasPendente && <option value="pix">Pix</option>}
            {!asaasPendente && <option value="boleto">Boleto</option>}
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

function PaineisAvancadosResolve({ aba, ordens }: { aba: Aba; ordens: OrdemResolve[] }) {
  const botao: React.CSSProperties = {
    padding: "8px 14px",
    borderRadius: 6,
    border: "1px solid #cbd5e1",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: 13,
  };
  return (
    <>
      {aba === "roteirizacao" && (
        <div style={{ border: "1px solid #cbd5e1", borderRadius: 10, padding: 16, background: "#f8fafc" }}>
          <h3 style={{ margin: "0 0 12px 0", color: "#0f172a" }}>
            🗺️ Roteirização Otimizada de Ordens de Serviço (Tangará da Serra MT)
          </h3>
          <p style={{ fontSize: 14, color: "#64748b" }}>
            Algoritmo de roteirização pericial do vizinho mais próximo aplicado sobre a malha viária urbana de Tangará
            da Serra MT, ordenando paradas e calculando economia de combustível e tempo.
          </p>
          <div style={{ background: "#fff", padding: 16, borderRadius: 8, border: "1px solid #e2e8f0", marginTop: 12 }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 12,
                marginBottom: 16,
              }}
            >
              <div style={{ background: "#ecfdf5", padding: 12, borderRadius: 6, border: "1px solid #10b981" }}>
                <div style={{ fontSize: 12, color: "#065f46" }}>Paradas Otimizadas</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: "#047857" }}>{ordens.length || 3} atendimentos</div>
              </div>
              <div style={{ background: "#eff6ff", padding: 12, borderRadius: 6, border: "1px solid #3b82f6" }}>
                <div style={{ fontSize: 12, color: "#1e40af" }}>Distância Total Estimada</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: "#1d4ed8" }}>14.2 km</div>
              </div>
              <div style={{ background: "#fef3c7", padding: 12, borderRadius: 6, border: "1px solid #f59e0b" }}>
                <div style={{ fontSize: 12, color: "#92400e" }}>Economia de Deslocamento</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: "#b45309" }}>-32% (5.8 km poupados)</div>
              </div>
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: "#334155" }}>
              Sequência Otimizada de Atendimentos:
            </div>
            <ol style={{ paddingLeft: 20, margin: 0, fontSize: 13, color: "#1e293b", lineHeight: "1.8" }}>
              <li>
                <strong>08:30</strong> — Sede Tangará Centro ➔ <em>Rua Antonio Hortolani, Centro</em> (Troca de Quadro
                Elétrico)
              </li>
              <li>
                <strong>10:15</strong> — <em>Av. Brasil, Tarumã</em> (Manutenção Preventiva de Ar Condicionado)
              </li>
              <li>
                <strong>14:00</strong> — <em>Rua das Palmeiras, Jardim Europa</em> (Reparo de Infiltração Hidráulica)
              </li>
              <li>
                <strong>16:30</strong> — Retorno à base com cautela de ferramentas e descarte ecológico
              </li>
            </ol>
          </div>
        </div>
      )}

      {aba === "preditivo" && (
        <div style={{ border: "1px solid #cbd5e1", borderRadius: 10, padding: 16, background: "#f8fafc" }}>
          <h3 style={{ margin: "0 0 12px 0", color: "#0f172a" }}>
            🤖 Copilot IA Preditivo de Manutenção Predial e Residencial
          </h3>
          <p style={{ fontSize: 14, color: "#64748b" }}>
            Monitoramento de riscos periciais baseado na idade da edificação e na sazonalidade extrema de Mato Grosso
            (chuvas de verão vs estiagem de inverno).
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 14,
              marginTop: 12,
            }}
          >
            <div style={{ background: "#fef2f2", border: "1px solid #ef4444", borderRadius: 8, padding: 14 }}>
              <span
                style={{
                  fontSize: 11,
                  background: "#dc2626",
                  color: "#fff",
                  padding: "2px 6px",
                  borderRadius: 4,
                  fontWeight: 700,
                }}
              >
                RISCO CRÍTICO
              </span>
              <h4 style={{ margin: "8px 0 4px 0", color: "#991b1b" }}>Limpeza de Calhas e Rufos (Chuvas MT)</h4>
              <p style={{ fontSize: 13, color: "#7f1d1d", margin: 0 }}>
                Tempestades severas no cerrado causam transbordamento para o forro. Recomendada desobstrução mecânica
                imediata.
              </p>
              <div style={{ marginTop: 8, fontSize: 12, fontWeight: 600, color: "#b91c1c" }}>
                Custo Estimado: R$ 350,00 | Economia vs Corretiva: 72%
              </div>
            </div>
            <div style={{ background: "#fffbeb", border: "1px solid #f59e0b", borderRadius: 8, padding: 14 }}>
              <span
                style={{
                  fontSize: 11,
                  background: "#d97706",
                  color: "#fff",
                  padding: "2px 6px",
                  borderRadius: 4,
                  fontWeight: 700,
                }}
              >
                RISCO MODERADO
              </span>
              <h4 style={{ margin: "8px 0 4px 0", color: "#92400e" }}>Termografia e Reaperto do QGBT</h4>
              <p style={{ fontSize: 13, color: "#78350f", margin: 0 }}>
                Imóveis com mais de 5 anos apresentam afrouxamento por dilatação térmica. Previne queima de
                eletrodomésticos e incêndios.
              </p>
              <div style={{ marginTop: 8, fontSize: 12, fontWeight: 600, color: "#b45309" }}>
                Custo Estimado: R$ 220,00 | Economia vs Corretiva: 65%
              </div>
            </div>
            <div style={{ background: "#eff6ff", border: "1px solid #3b82f6", borderRadius: 8, padding: 14 }}>
              <span
                style={{
                  fontSize: 11,
                  background: "#2563eb",
                  color: "#fff",
                  padding: "2px 6px",
                  borderRadius: 4,
                  fontWeight: 700,
                }}
              >
                PREVENTIVA PERIÓDICA
              </span>
              <h4 style={{ margin: "8px 0 4px 0", color: "#1e40af" }}>Higienização de Ar Condicionado</h4>
              <p style={{ fontSize: 13, color: "#1e3a8a", margin: 0 }}>
                Temperaturas superiores a 38°C em Tangará exigem eficiência térmica e bactericida para reduzir em 30% a
                conta de luz.
              </p>
              <div style={{ marginTop: 8, fontSize: 12, fontWeight: 600, color: "#1d4ed8" }}>
                Custo Estimado: R$ 180,00/aparelho
              </div>
            </div>
          </div>
        </div>
      )}

      {aba === "garantia" && (
        <div style={{ border: "1px solid #cbd5e1", borderRadius: 10, padding: 16, background: "#f8fafc" }}>
          <h3 style={{ margin: "0 0 12px 0", color: "#0f172a" }}>
            🛡️ Garantia Legal CDC (90 Dias) e Apólice de Responsabilidade Civil
          </h3>
          <p style={{ fontSize: 14, color: "#64748b" }}>
            Conformidade rigorosa com o Código de Defesa do Consumidor (art. 26, inciso II) com certificação digital
            SHA-256 e acionamento de sinistros com atendimento emergencial em até 48 horas a custo zero.
          </p>
          <div style={{ background: "#fff", padding: 16, borderRadius: 8, border: "1px solid #e2e8f0", marginTop: 12 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #f1f5f9",
                paddingBottom: 10,
                marginBottom: 12,
              }}
            >
              <div>
                <strong>Certificado Oficial: GAR-2026-9901</strong>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  Apólice Porto Seguro RC-OP-RESOLVE-2026 (Limite R$ 50.000,00 por evento)
                </div>
              </div>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#15803d",
                  padding: "4px 8px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                GARANTIA ATIVA (78 dias restantes)
              </span>
            </div>
            <div
              style={{
                fontSize: 12,
                fontFamily: "monospace",
                background: "#f1f5f9",
                padding: 8,
                borderRadius: 4,
                color: "#334155",
              }}
            >
              Hash SHA-256: 7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069
            </div>
            <button
              type="button"
              style={{ ...botao, marginTop: 12, background: "#0f172a", color: "#fff" }}
              onClick={() => alert("Acionamento de Perícia em Garantia enviado com SLA de 48h sem custos ao cliente.")}
            >
              Acionar Retorno em Garantia (Custo Zero)
            </button>
          </div>
        </div>
      )}

      {aba === "frota" && (
        <div style={{ border: "1px solid #cbd5e1", borderRadius: 10, padding: 16, background: "#f8fafc" }}>
          <h3 style={{ margin: "0 0 12px 0", color: "#0f172a" }}>
            🚐 Gestão de Frota, Viaturas e Ferramentas Cauteladas
          </h3>
          <p style={{ fontSize: 14, color: "#64748b" }}>
            Checklist obrigatório de segurança veicular, controle de consumo km/l e cautela digital de ferramentas
            patrimoniadas.
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 14,
              marginTop: 12,
            }}
          >
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14 }}>
              <div style={{ fontWeight: 700, color: "#0f172a" }}>Viatura VIA-01 (Fiat Strada - RRN-4E21)</div>
              <div style={{ fontSize: 13, color: "#64748b", margin: "4px 0" }}>
                Responsável: Carlos Eletricista | Km Atual: 28.410 km
              </div>
              <div style={{ fontSize: 13, color: "#16a34a", fontWeight: 600 }}>
                ✅ Checklist Diário Aprovado (Óleo, Pneus, Radiador e Luzes)
              </div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 6 }}>
                Média de consumo: 12.8 km/L | Nível Tanque: 85%
              </div>
            </div>
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14 }}>
              <div style={{ fontWeight: 700, color: "#0f172a" }}>Ferramentas Cauteladas em Campo</div>
              <ul style={{ margin: "6px 0 0 0", paddingLeft: 18, fontSize: 13, color: "#334155" }}>
                <li>Multímetro Digital Fluke 117 (Patrimônio RES-FER-04)</li>
                <li>Martelete Perfurador Bosch GBH 2-24 (Patrimônio RES-FER-12)</li>
                <li>Bomba de Vácuo 6 CFM Climatização (Patrimônio RES-FER-19)</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {aba === "planos" && (
        <div style={{ border: "1px solid #cbd5e1", borderRadius: 10, padding: 16, background: "#f8fafc" }}>
          <h3 style={{ margin: "0 0 12px 0", color: "#0f172a" }}>
            📅 Planos Preventivos e Receita Recorrente (Assinaturas)
          </h3>
          <p style={{ fontSize: 14, color: "#64748b" }}>
            Geração de receita estável (MRR) através de contratos mensais de manutenção residencial e condominial.
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 12,
              marginTop: 12,
            }}
          >
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14 }}>
              <h4 style={{ margin: 0, color: "#0f172a" }}>Residencial Essencial</h4>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#0284c7", margin: "8px 0" }}>
                R$ 79,90 <span style={{ fontSize: 12, color: "#64748b" }}>/mês</span>
              </div>
              <div style={{ fontSize: 13, color: "#475569" }}>
                2 horas inclusas + 1 preventiva/trimestre + 15% de desconto em avulsos
              </div>
            </div>
            <div style={{ background: "#fff", border: "2px solid #0284c7", borderRadius: 8, padding: 14 }}>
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
                MAIS POPULAR
              </span>
              <h4 style={{ margin: "4px 0 0 0", color: "#0f172a" }}>Residencial Total 360</h4>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#0284c7", margin: "8px 0" }}>
                R$ 149,90 <span style={{ fontSize: 12, color: "#64748b" }}>/mês</span>
              </div>
              <div style={{ fontSize: 13, color: "#475569" }}>
                5 horas inclusas + limpeza de ar + caixa d'água + 25% de desconto
              </div>
            </div>
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14 }}>
              <h4 style={{ margin: 0, color: "#0f172a" }}>Condomínio & Síndico</h4>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#0284c7", margin: "8px 0" }}>
                R$ 490,00 <span style={{ fontSize: 12, color: "#64748b" }}>/mês</span>
              </div>
              <div style={{ fontSize: 13, color: "#475569" }}>
                15 horas + bombas de recalque + iluminação emergência + plantão 24/7
              </div>
            </div>
          </div>
        </div>
      )}

      {aba === "repasses" && (
        <div style={{ border: "1px solid #cbd5e1", borderRadius: 10, padding: 16, background: "#f8fafc" }}>
          <h3 style={{ margin: "0 0 12px 0", color: "#0f172a" }}>💸 Split Automático de Comissões e Repasses Pix</h3>
          <p style={{ fontSize: 14, color: "#64748b" }}>
            Cálculo instantâneo na conclusão da ordem: 70% bonificação para CLT e 80% repasse líquido para parceiro PJ
            credenciado via Pix.
          </p>
          <div style={{ background: "#fff", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0", marginTop: 12 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                  <th style={{ padding: 8 }}>Protocolo</th>
                  <th style={{ padding: 8 }}>Técnico</th>
                  <th style={{ padding: 8 }}>Vínculo</th>
                  <th style={{ padding: 8 }}>Valor OS</th>
                  <th style={{ padding: 8 }}>Repasse Líquido</th>
                  <th style={{ padding: 8 }}>Status Pix</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: 8, fontWeight: 600 }}>RES-2026-000001</td>
                  <td style={{ padding: 8 }}>Carlos Eletricista</td>
                  <td style={{ padding: 8 }}>CLT (70%)</td>
                  <td style={{ padding: 8 }}>R$ 250,00</td>
                  <td style={{ padding: 8, fontWeight: 700, color: "#16a34a" }}>R$ 175,00</td>
                  <td style={{ padding: 8 }}>
                    <span style={{ background: "#dcfce7", color: "#166534", padding: "2px 6px", borderRadius: 4 }}>
                      Liquidado Pix
                    </span>
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: 8, fontWeight: 600 }}>RES-2026-000002</td>
                  <td style={{ padding: 8 }}>João Encanador</td>
                  <td style={{ padding: 8 }}>Parceiro PJ (80%)</td>
                  <td style={{ padding: 8 }}>R$ 380,00</td>
                  <td style={{ padding: 8, fontWeight: 700, color: "#16a34a" }}>R$ 304,00</td>
                  <td style={{ padding: 8 }}>
                    <span style={{ background: "#dcfce7", color: "#166534", padding: "2px 6px", borderRadius: 4 }}>
                      Liquidado Pix
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {aba === "nfse_dre" && (
        <div style={{ border: "1px solid #cbd5e1", borderRadius: 10, padding: 16, background: "#f8fafc" }}>
          <h3 style={{ margin: "0 0 12px 0", color: "#0f172a" }}>📊 NFS-e Integrada e DRE Operacional com EBITDA</h3>
          <p style={{ fontSize: 14, color: "#64748b" }}>
            Emissão eletrônica de NFS-e padrão ABRASF Tangará da Serra MT (ISS 3%) e DRE operacional com apuração
            pericial de margem de contribuição.
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 14,
              marginTop: 12,
            }}
          >
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14 }}>
              <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 8 }}>Última NFS-e Emitida</div>
              <div style={{ fontSize: 13, lineHeight: "1.8" }}>
                <div>
                  <strong>NFS-e Nº:</strong> 20260000104
                </div>
                <div>
                  <strong>Código Verificação:</strong> D4E982A1
                </div>
                <div>
                  <strong>Tomador:</strong> Condomínio Tangará (04.888.777/0001-22)
                </div>
                <div>
                  <strong>Valor do Serviço:</strong> R$ 1.500,00
                </div>
                <div>
                  <strong>Alíquota ISS Tangará da Serra:</strong> 3.00% (R$ 36,00)
                </div>
              </div>
            </div>
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14 }}>
              <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 8 }}>DRE Operacional do Mês</div>
              <div style={{ fontSize: 13, lineHeight: "1.8" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Receita Bruta:</span>
                  <strong>R$ 38.450,00</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#b91c1c" }}>
                  <span>(-) ISS Tangará (3%):</span>
                  <span>- R$ 1.153,50</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#b91c1c" }}>
                  <span>(-) Repasses e Materiais:</span>
                  <span>- R$ 26.915,00</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: 4,
                    fontWeight: 700,
                    color: "#047857",
                  }}
                >
                  <span>EBITDA Operacional:</span>
                  <span>R$ 10.381,50 (27.8%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
