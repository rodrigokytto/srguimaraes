/**
 * Telas da onda 11 da Resolve, todas lendo e gravando no servidor (nada fixo na tela):
 * - carga da tabela SINAPI do mês (com fonte), que alimenta a vitrine e a referência do catálogo;
 * - conversas do WhatsApp com triagem e abertura do pedido (só com o "SIM" do cliente);
 * - copiloto de diagnóstico com o histórico de ordens (Cérebro, ou regra rotulada).
 */
import { useCallback, useEffect, useState } from "react";
import {
  type ConversaResolveResumo,
  type MensagemConversaResolve,
  type ReferenciaSinapiResolve,
  type RespostaCopilotoResolve,
  reaisCentavos,
  resolveEquipe,
} from "../../lib/resolveApi";

const caixa: React.CSSProperties = {
  border: "1px solid #cbd5e1",
  borderRadius: 10,
  padding: 14,
  background: "#f8fafc",
  marginTop: 12,
};
const campo: React.CSSProperties = {
  padding: "6px 10px",
  borderRadius: 8,
  border: "1px solid #cbd5e1",
  fontSize: 13,
};

/** Carga mensal da tabela SINAPI (CSV oficial ou do ETL aprovado), com mês, UF, regime e fonte. */
export function CargaSinapiResolve() {
  const [cargas, setCargas] = useState<(ReferenciaSinapiResolve & { carregadaPor: string })[]>([]);
  const [vigente, setVigente] = useState<string | null>(null);
  const [mes, setMes] = useState("");
  const [fonte, setFonte] = useState("");
  const [uf, setUf] = useState("MT");
  const [desoneracao, setDesoneracao] = useState<"desonerado" | "nao_desonerado">("nao_desonerado");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const r = await resolveEquipe.sinapiCargas();
      setCargas(r.cargas);
      setVigente(r.vigente);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const enviar = async () => {
    if (!arquivo) return;
    setEnviando(true);
    setMsg(null);
    try {
      const csv = await arquivo.text();
      const r = await resolveEquipe.carregarSinapi({ mes, fonte, uf, desoneracao, csv });
      setMsg(`Carga de ${r.carga.mes} gravada: ${r.lidos} itens lidos, ${r.ignoradas} linhas ignoradas.`);
      setArquivo(null);
      await carregar();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div style={caixa}>
      <h4 style={{ margin: "0 0 6px" }}>Referência SINAPI do mês</h4>
      <p style={{ fontSize: 13, color: "#475569", margin: "0 0 8px" }}>
        A vitrine e a referência do catálogo leem só a tabela carregada aqui.{" "}
        {vigente ? `Vigente: ${vigente}.` : "Nenhuma tabela carregada ainda."}
      </p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} style={campo} aria-label="Mês" />
        <input value={uf} onChange={(e) => setUf(e.target.value.toUpperCase())} style={{ ...campo, width: 56 }} />
        <select
          value={desoneracao}
          onChange={(e) => setDesoneracao(e.target.value as typeof desoneracao)}
          style={campo}
          aria-label="Regime"
        >
          <option value="nao_desonerado">Não desonerado</option>
          <option value="desonerado">Desonerado</option>
        </select>
        <input
          placeholder="Fonte (ex.: Caixa, relatório SINAPI MT)"
          value={fonte}
          onChange={(e) => setFonte(e.target.value)}
          style={{ ...campo, flex: "1 1 240px" }}
        />
        <input type="file" accept=".csv,text/csv" onChange={(e) => setArquivo(e.target.files?.[0] ?? null)} />
        <button
          type="button"
          style={campo}
          disabled={!arquivo || !mes || fonte.trim().length < 3 || enviando}
          onClick={() => void enviar()}
        >
          {enviando ? "Enviando…" : "Carregar tabela"}
        </button>
      </div>
      {msg && <p style={{ fontSize: 13, margin: "8px 0 0" }}>{msg}</p>}
      {cargas.length > 0 && (
        <table style={{ width: "100%", marginTop: 10, fontSize: 13, borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left" }}>
              <th>Mês</th>
              <th>UF</th>
              <th>Itens</th>
              <th>Composições</th>
              <th>Insumos</th>
              <th>Fonte</th>
              <th>Carregada em</th>
            </tr>
          </thead>
          <tbody>
            {cargas.map((c) => (
              <tr key={c.mes} style={{ borderTop: "1px solid #e2e8f0" }}>
                <td>
                  {c.mes}
                  {c.mes === vigente ? " (vigente)" : ""}
                </td>
                <td>{c.uf}</td>
                <td>{c.total.toLocaleString("pt-BR")}</td>
                <td>{c.composicoes.toLocaleString("pt-BR")}</td>
                <td>{c.insumos.toLocaleString("pt-BR")}</td>
                <td>{c.fonte}</td>
                <td>{new Date(c.carregadaEm).toLocaleString("pt-BR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** Conversas que chegaram pelo WhatsApp oficial: triagem, mensagens e abertura do pedido com consentimento. */
export function ConversasWhatsappResolve() {
  const [conversas, setConversas] = useState<ConversaResolveResumo[]>([]);
  const [aberta, setAberta] = useState<(ConversaResolveResumo & { mensagens: MensagemConversaResolve[] }) | null>(null);
  const [f, setF] = useState({ nome: "", endereco: "", bairro: "", servico: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const carregar = useCallback(async () => {
    try {
      setConversas((await resolveEquipe.conversas()).conversas);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);
  const abrir = async (id: string) => {
    setMsg(null);
    try {
      setAberta((await resolveEquipe.conversa(id)).conversa);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  const abrirPedido = async () => {
    if (!aberta) return;
    setMsg(null);
    try {
      const r = await resolveEquipe.abrirPedidoDaConversa(aberta.id, {
        nome: f.nome,
        endereco: f.endereco,
        bairro: f.bairro,
        servicos: [{ descricao: f.servico }],
      });
      setMsg(`Pedido ${r.protocolo} aberto.`);
      await abrir(aberta.id);
      await carregar();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  return (
    <div style={caixa}>
      <h4 style={{ margin: "0 0 6px" }}>Conversas do WhatsApp</h4>
      <p style={{ fontSize: 13, color: "#475569", margin: "0 0 8px" }}>
        Mensagens que chegaram pelo canal oficial, com a triagem (regra de segurança + IA quando configurada). O pedido
        só abre depois do SIM do cliente.
      </p>
      {msg && <p style={{ fontSize: 13 }}>{msg}</p>}
      {conversas.length === 0 && <p style={{ fontSize: 13 }}>Nenhuma conversa recebida.</p>}
      <ul style={{ paddingLeft: 18, fontSize: 13 }}>
        {conversas.map((c) => (
          <li key={c.id}>
            <button type="button" style={campo} onClick={() => void abrir(c.id)}>
              {c.telefone}
            </button>{" "}
            {c.triagem ? `${c.triagem.categoria} · ${c.triagem.urgencia}${c.triagem.alerta ? " · ALERTA" : ""}` : ""}
            {c.consentimento ? " · autorizou" : " · sem autorização"}
            {c.protocolo ? ` · pedido ${c.protocolo}` : ""}
          </li>
        ))}
      </ul>
      {aberta && (
        <div style={{ marginTop: 8 }}>
          <ol style={{ paddingLeft: 18, fontSize: 13 }}>
            {aberta.mensagens.map((m) => (
              <li key={m.id}>
                <strong>{m.de}</strong> ({new Date(m.em).toLocaleString("pt-BR")}): {m.texto}
                {m.enviada === false ? ` [não enviada: ${m.motivo}]` : ""}
              </li>
            ))}
          </ol>
          {!aberta.protocolo && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <input
                placeholder="Nome"
                value={f.nome}
                onChange={(e) => setF({ ...f, nome: e.target.value })}
                style={campo}
              />
              <input
                placeholder="Endereço"
                value={f.endereco}
                onChange={(e) => setF({ ...f, endereco: e.target.value })}
                style={campo}
              />
              <input
                placeholder="Bairro"
                value={f.bairro}
                onChange={(e) => setF({ ...f, bairro: e.target.value })}
                style={campo}
              />
              <input
                placeholder="Serviço"
                value={f.servico}
                onChange={(e) => setF({ ...f, servico: e.target.value })}
                style={campo}
              />
              <button
                type="button"
                style={campo}
                disabled={!aberta.consentimento || !f.nome || !f.endereco || !f.bairro || !f.servico}
                onClick={() => void abrirPedido()}
              >
                Abrir pedido
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Copiloto de diagnóstico: casos parecidos do histórico gravado e sugestão do Cérebro (ou regra rotulada). */
export function CopilotoResolve() {
  const [sintoma, setSintoma] = useState("");
  const [ambiente, setAmbiente] = useState("");
  const [r, setR] = useState<RespostaCopilotoResolve | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const consultar = async () => {
    setErro(null);
    try {
      setR(await resolveEquipe.copiloto({ descricaoSintoma: sintoma, localizacaoAmbiente: ambiente }));
    } catch (e) {
      setErro((e as Error).message);
    }
  };
  return (
    <div style={caixa}>
      <h4 style={{ margin: "0 0 6px" }}>Copiloto de diagnóstico</h4>
      <p style={{ fontSize: 13, color: "#475569", margin: "0 0 8px" }}>
        Usa as ordens concluídas desta empresa (serviços e laudos dos técnicos). Sem IA configurada, mostra a regra
        sobre o histórico e diz isso.
      </p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <input
          placeholder="Sintoma relatado"
          value={sintoma}
          onChange={(e) => setSintoma(e.target.value)}
          style={{ ...campo, flex: "2 1 280px" }}
        />
        <input
          placeholder="Ambiente (opcional)"
          value={ambiente}
          onChange={(e) => setAmbiente(e.target.value)}
          style={{ ...campo, flex: "1 1 160px" }}
        />
        <button type="button" style={campo} disabled={sintoma.trim().length < 3} onClick={() => void consultar()}>
          Consultar
        </button>
      </div>
      {erro && <p style={{ fontSize: 13 }}>{erro}</p>}
      {r && (
        <div style={{ fontSize: 13, marginTop: 8 }}>
          <p style={{ margin: "0 0 6px" }}>
            <strong>{r.origem === "ia" ? "IA" : "Regra (sem IA)"}</strong> · {r.motor} · {r.baseHistorica} caso(s)
            parecido(s)
          </p>
          {r.avisos.map((a) => (
            <p key={a} style={{ margin: "0 0 4px", color: "#92400e" }}>
              {a}
            </p>
          ))}
          {r.diagnostico?.causaProvavel && (
            <p style={{ margin: "0 0 6px" }}>
              Causa provável: {r.diagnostico.causaProvavel} (confiança {r.diagnostico.confianca})
            </p>
          )}
          {r.diagnostico && r.diagnostico.procedimento.length > 0 && (
            <ol style={{ paddingLeft: 18 }}>
              {r.diagnostico.procedimento.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
          )}
          {r.diagnostico && r.diagnostico.servicos.length > 0 && (
            <p style={{ margin: "0 0 6px" }}>
              Serviços do catálogo:{" "}
              {r.diagnostico.servicos.map((s) => `${s.nome} (${reaisCentavos(s.precoCentavos)})`).join(", ")}
            </p>
          )}
          {r.referenciaHistorica && (
            <p style={{ margin: "0 0 6px" }}>
              Valor médio em {r.referenciaHistorica.casos} caso(s) parecido(s):{" "}
              {reaisCentavos(r.referenciaHistorica.mediaCentavos)}
            </p>
          )}
          {r.casos.length > 0 && (
            <ul style={{ paddingLeft: 18 }}>
              {r.casos.map((c) => (
                <li key={c.protocolo}>
                  {c.protocolo}: {c.servicos.map((s) => s.nome).join(", ")}
                  {c.laudo ? ` — ${c.laudo.diagnostico}` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
