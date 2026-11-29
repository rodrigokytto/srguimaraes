/**
 * Telas da onda 11 da Resolve, todas lendo e gravando no servidor (nada fixo na tela):
 * - carga da tabela SINAPI do mês (com fonte), que alimenta a vitrine e a referência do catálogo.
 */
import { useCallback, useEffect, useState } from "react";
import { type ReferenciaSinapiResolve, resolveEquipe } from "../../lib/resolveApi";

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
