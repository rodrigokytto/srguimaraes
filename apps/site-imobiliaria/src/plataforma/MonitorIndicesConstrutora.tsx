import { Building2, RefreshCw } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";

/**
 * Monitor de índices da construção: tudo vem das leituras gravadas por empresa.
 * INCC e IPCA: botão que consulta o SGS do Banco Central e grava. CUB-MT e SINAPI-MT: carga mensal com a
 * URL da publicação. Sem leitura gravada, o cartão diz "sem carga". Reajuste só com o que foi gravado.
 */

type Indice = "INCC" | "IPCA" | "CUB-MT" | "SINAPI-MT";

export interface LeituraIndiceTela {
  indice: Indice;
  referencia: string;
  valor: number;
  unidade: "%_mes" | "R$/m2";
  fonte: string;
  fonteUrl: string;
  serieSgs?: number;
  detalhe?: string;
  consultadoEm: string;
  registradoPor: string;
}

export interface SituacaoIndiceTela {
  indice: Indice;
  rotulo: string;
  situacao: "com_carga" | "sem_carga";
  ultima: LeituraIndiceTela | null;
  acumulado12mPct: number | null;
  mesesFaltando12m: string[];
  mensagem?: string;
}

interface Monitor {
  indices: SituacaoIndiceTela[];
  baseComposicoesSinapi: { uf: string; mes: string; desoneracao: string; quantidade: number }[];
}

type ResultadoReajuste =
  | { calculado: true; fator: number; variacaoPct: number; valorReajustadoCentavos: number; metodo: string }
  | { calculado: false; motivo: string; mesesFaltando: string[] };

function cabecalhos(json = false): Record<string, string> {
  const token = lerTokenPainel();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pct = (v: number) => `${v >= 0 ? "+" : ""}${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR");

/** Texto do cartão de um índice: valor e fonte só quando há leitura gravada. */
export function textoCartaoIndice(s: SituacaoIndiceTela): { valor: string; detalhe: string } {
  if (s.situacao === "sem_carga" || !s.ultima) return { valor: "Sem carga", detalhe: s.mensagem ?? "Sem carga." };
  const u = s.ultima;
  const valor = u.unidade === "%_mes" ? `${pct(u.valor)} no mês` : `${brl(u.valor)}/m²`;
  const acumulado =
    s.acumulado12mPct !== null
      ? ` • 12 meses: ${pct(s.acumulado12mPct)}`
      : u.unidade === "%_mes" && s.mesesFaltando12m.length
        ? ` • 12 meses: faltam ${s.mesesFaltando12m.length} mês(es)`
        : "";
  return {
    valor,
    detalhe: `Ref. ${u.referencia}${u.detalhe ? ` (${u.detalhe})` : ""}${acumulado} • ${u.fonte} • consultado em ${dataHora(u.consultadoEm)}`,
  };
}

const cartao: React.CSSProperties = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: "10px",
  padding: "16px",
  display: "flex",
  flexDirection: "column",
  gap: "6px",
};
const campo: React.CSSProperties = {
  padding: "8px",
  border: "1px solid #cbd5e1",
  borderRadius: "6px",
  fontSize: "13px",
};
const botao: React.CSSProperties = {
  padding: "8px 12px",
  background: "#2563eb",
  color: "#fff",
  border: "none",
  borderRadius: "6px",
  fontWeight: 600,
  cursor: "pointer",
  fontSize: "13px",
};

export function MonitorIndicesConstrutora() {
  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [carga, setCarga] = useState({
    indice: "CUB-MT" as "CUB-MT" | "SINAPI-MT",
    referencia: "",
    valor: "",
    detalhe: "",
    fonte: "",
    fonteUrl: "",
  });
  const [reajuste, setReajuste] = useState({ indice: "INCC" as Indice, mesBase: "", mesReajuste: "", valor: "" });
  const [resultado, setResultado] = useState<ResultadoReajuste | null>(null);

  const carregar = useCallback(async () => {
    try {
      const r = await fetch("/api/construtora/indices", { headers: cabecalhos() });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.erro ?? `Erro ${r.status}`);
      setMonitor({ indices: d.indices, baseComposicoesSinapi: d.baseComposicoesSinapi });
      setErro("");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível ler os índices.");
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const postar = async (url: string, corpo: unknown) => {
    const r = await fetch(url, { method: "POST", headers: cabecalhos(true), body: JSON.stringify(corpo) });
    const d = await r.json();
    if (!r.ok || !d.ok) throw new Error(d.erro ?? `Erro ${r.status}`);
    return d;
  };

  const atualizarBcb = async () => {
    setOcupado(true);
    setAviso("");
    try {
      const d = await postar("/api/construtora/indices/atualizar-bcb", {});
      setAviso(
        (d.resultado as { indice: string; gravadas: number; erro?: string }[])
          .map((x) => (x.erro ? `${x.indice}: ${x.erro}` : `${x.indice}: ${x.gravadas} leitura(s) gravada(s)`))
          .join(" • "),
      );
      await carregar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Falha ao atualizar.");
    } finally {
      setOcupado(false);
    }
  };

  const gravarCarga = async (e: React.FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    setAviso("");
    try {
      const d = await postar("/api/construtora/indices/carga", {
        indice: carga.indice,
        referencia: carga.referencia,
        valor: Number(carga.valor.replace(",", ".")),
        ...(carga.detalhe.trim() ? { detalhe: carga.detalhe.trim() } : {}),
        fonte: carga.fonte,
        fonteUrl: carga.fonteUrl,
      });
      setAviso(`${d.leitura.indice} ${d.leitura.referencia} gravado.`);
      await carregar();
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "Falha ao gravar.");
    } finally {
      setOcupado(false);
    }
  };

  const calcularReajuste = async (e: React.FormEvent) => {
    e.preventDefault();
    setResultado(null);
    try {
      const d = await postar("/api/construtora/indices/reajuste", {
        indice: reajuste.indice,
        mesBase: reajuste.mesBase,
        mesReajuste: reajuste.mesReajuste,
        valorCentavos: Math.round(Number(reajuste.valor.replace(",", ".")) * 100),
      });
      setResultado(d as ResultadoReajuste);
    } catch (err) {
      setResultado({ calculado: false, motivo: err instanceof Error ? err.message : "Falha.", mesesFaltando: [] });
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
        <h3 style={{ margin: 0, fontSize: "16px", display: "flex", alignItems: "center", gap: "6px" }}>
          <Building2 size={18} /> Índices gravados da construtora
        </h3>
        <button type="button" style={botao} disabled={ocupado} onClick={() => void atualizarBcb()}>
          <RefreshCw size={14} /> Atualizar INCC e IPCA (Banco Central)
        </button>
      </div>
      {erro && <div style={{ color: "#b91c1c", fontSize: "13px" }}>{erro}</div>}
      {aviso && <div style={{ color: "#1e3a8a", fontSize: "13px" }}>{aviso}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
        {(monitor?.indices ?? []).map((s) => {
          const t = textoCartaoIndice(s);
          return (
            <div key={s.indice} style={cartao}>
              <span style={{ fontSize: "12px", color: "#64748b" }}>{s.rotulo}</span>
              <strong style={{ fontSize: "20px", color: s.situacao === "sem_carga" ? "#94a3b8" : "#0f172a" }}>
                {t.valor}
              </strong>
              <span style={{ fontSize: "12px", color: "#475569" }}>{t.detalhe}</span>
              {s.ultima && /^https?:\/\//i.test(s.ultima.fonteUrl) && (
                <a href={s.ultima.fonteUrl} target="_blank" rel="noreferrer" style={{ fontSize: "12px" }}>
                  Ver fonte
                </a>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ fontSize: "12px", color: "#475569" }}>
        Base de composições SINAPI importada:{" "}
        {monitor?.baseComposicoesSinapi.length
          ? monitor.baseComposicoesSinapi.map((b) => `${b.uf} ${b.mes} ${b.desoneracao} (${b.quantidade})`).join(" • ")
          : "sem carga (importe o arquivo da Caixa em Orçamento > SINAPI)."}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px" }}>
        <form onSubmit={gravarCarga} style={cartao}>
          <strong style={{ fontSize: "14px" }}>Carga mensal de CUB-MT ou SINAPI-MT</strong>
          <select
            style={campo}
            value={carga.indice}
            onChange={(e) => setCarga({ ...carga, indice: e.target.value as "CUB-MT" | "SINAPI-MT" })}
          >
            <option value="CUB-MT">CUB-MT (Sinduscon-MT)</option>
            <option value="SINAPI-MT">SINAPI-MT (Caixa/IBGE)</option>
          </select>
          <input
            style={campo}
            type="month"
            required
            value={carga.referencia}
            onChange={(e) => setCarga({ ...carga, referencia: e.target.value })}
            aria-label="Mês de referência"
          />
          <input
            style={campo}
            inputMode="decimal"
            required
            placeholder="Valor em R$/m²"
            value={carga.valor}
            onChange={(e) => setCarga({ ...carga, valor: e.target.value })}
          />
          <input
            style={campo}
            placeholder={carga.indice === "CUB-MT" ? "Padrão (ex.: R8-N)" : "Regime (desonerado / não desonerado)"}
            value={carga.detalhe}
            onChange={(e) => setCarga({ ...carga, detalhe: e.target.value })}
          />
          <input
            style={campo}
            required
            placeholder="Fonte (ex.: Sinduscon-MT, Caixa)"
            value={carga.fonte}
            onChange={(e) => setCarga({ ...carga, fonte: e.target.value })}
          />
          <input
            style={campo}
            type="url"
            required
            placeholder="URL da publicação"
            value={carga.fonteUrl}
            onChange={(e) => setCarga({ ...carga, fonteUrl: e.target.value })}
          />
          <button type="submit" style={botao} disabled={ocupado}>
            Gravar carga
          </button>
        </form>

        <form onSubmit={calcularReajuste} style={cartao}>
          <strong style={{ fontSize: "14px" }}>Reajuste de contrato (só com índices gravados)</strong>
          <select
            style={campo}
            value={reajuste.indice}
            onChange={(e) => setReajuste({ ...reajuste, indice: e.target.value as Indice })}
          >
            <option value="INCC">INCC</option>
            <option value="IPCA">IPCA</option>
            <option value="CUB-MT">CUB-MT</option>
            <option value="SINAPI-MT">SINAPI-MT</option>
          </select>
          <label style={{ fontSize: "12px" }}>
            Mês-base
            <input
              style={{ ...campo, width: "100%" }}
              type="month"
              required
              value={reajuste.mesBase}
              onChange={(e) => setReajuste({ ...reajuste, mesBase: e.target.value })}
            />
          </label>
          <label style={{ fontSize: "12px" }}>
            Mês do reajuste
            <input
              style={{ ...campo, width: "100%" }}
              type="month"
              required
              value={reajuste.mesReajuste}
              onChange={(e) => setReajuste({ ...reajuste, mesReajuste: e.target.value })}
            />
          </label>
          <input
            style={campo}
            inputMode="decimal"
            required
            placeholder="Valor a reajustar (R$)"
            value={reajuste.valor}
            onChange={(e) => setReajuste({ ...reajuste, valor: e.target.value })}
          />
          <button type="submit" style={botao}>
            Calcular
          </button>
          {resultado &&
            (resultado.calculado ? (
              <div style={{ fontSize: "13px", color: "#065f46" }}>
                Valor reajustado: <strong>{brl(resultado.valorReajustadoCentavos / 100)}</strong> (
                {pct(resultado.variacaoPct)}). {resultado.metodo}
              </div>
            ) : (
              <div style={{ fontSize: "13px", color: "#92400e" }}>{resultado.motivo}</div>
            ))}
        </form>
      </div>
    </div>
  );
}
