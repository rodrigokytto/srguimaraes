import { FileCheck, Truck } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";

/**
 * Suprimentos em MT: DIFAL com a alíquota interna gravada (vigência e norma), frete só da cotação e CND
 * estadual do fornecedor enviada pela equipe (arquivo, validade e SHA-256). Nada de situação fixa:
 * sem certidão, "não registrada"; sem alíquota gravada, o DIFAL não é calculado.
 */

type SituacaoCnd = "valida" | "a_vencer" | "vencida" | "nao_registrada";

export interface CertidaoTela {
  id: string;
  fornecedorCnpj: string;
  numero?: string;
  validaAte: string;
  situacao: Exclude<SituacaoCnd, "nao_registrada">;
  diasRestantes: number;
  arquivo: { nome: string; sha256: string; tamanhoBytes: number };
  registradaPor: string;
  registradaEm: string;
}

interface Aliquota {
  uf: string;
  aliquotaPct: number;
  adicionalFcpPct?: number;
  vigenteDesde: string;
  norma: string;
  fonteUrl?: string;
}

type Difal =
  | { disponivel: false; motivo: string }
  | {
      disponivel: true;
      aliquotaInternaPct: number;
      adicionalFcpPct: number;
      aliquotaInterestadualPct: number;
      difalPct: number;
      valorDifalCentavos: number;
      normaInterestadual: string | null;
      vigencia: { vigenteDesde: string; norma: string } | null;
      observacao: string;
    };

interface ResultadoCalculo {
  difal: Difal;
  frete: { valorCentavos: number | null; mensagem?: string };
  custoEntregueCentavos: number | null;
  cndEstadual: { situacao: SituacaoCnd; mensagem: string; portalEmissao: string } | null;
}

const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");

function cabecalhos(json = false): Record<string, string> {
  const token = lerTokenPainel();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

const brl = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const reaisParaCentavos = (v: string) => Math.round(Number(v.replace(/\./g, "").replace(",", ".")) * 100);

export const ROTULO_SITUACAO_CND: Record<SituacaoCnd, string> = {
  valida: "Válida",
  a_vencer: "Vence em até 15 dias",
  vencida: "Vencida",
  nao_registrada: "Não registrada",
};

const COR_SITUACAO: Record<SituacaoCnd, string> = {
  valida: "#065f46",
  a_vencer: "#92400e",
  vencida: "#b91c1c",
  nao_registrada: "#475569",
};

const cartao: React.CSSProperties = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: "10px",
  padding: "16px",
  display: "flex",
  flexDirection: "column",
  gap: "8px",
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

const lerArquivoBase64 = (f: File) =>
  new Promise<string>((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1] ?? "");
    r.onerror = () => erro(new Error("Não foi possível ler o arquivo."));
    r.readAsDataURL(f);
  });

export function SuprimentosFiscaisMt() {
  const [aliquotas, setAliquotas] = useState<Aliquota[]>([]);
  const [certidoes, setCertidoes] = useState<CertidaoTela[]>([]);
  const [aviso, setAviso] = useState("");
  const [calculo, setCalculo] = useState({
    fornecedorCnpj: "",
    ufOrigem: "SP",
    valor: "",
    frete: "",
    importado: false,
  });
  const [resultado, setResultado] = useState<ResultadoCalculo | null>(null);
  const [novaAliquota, setNovaAliquota] = useState({
    uf: "MT",
    aliquotaPct: "",
    adicionalFcpPct: "",
    vigenteDesde: "",
    norma: "",
    fonteUrl: "",
  });
  const [cnd, setCnd] = useState({ cnpj: "", numero: "", validaAte: "", arquivo: null as File | null });
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const [a, c] = await Promise.all([
        fetch("/api/construtora/fiscal/aliquotas-icms", { headers: cabecalhos() }).then((r) => r.json()),
        fetch("/api/construtora/certidoes", { headers: cabecalhos() }).then((r) => r.json()),
      ]);
      if (a.ok) setAliquotas(a.aliquotas);
      if (c.ok) setCertidoes(c.certidoes);
      if (!a.ok || !c.ok) setAviso(a.erro ?? c.erro ?? "Não foi possível ler os dados fiscais.");
    } catch {
      setAviso("Não foi possível ler os dados fiscais.");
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

  const calcular = async (e: React.FormEvent) => {
    e.preventDefault();
    setAviso("");
    try {
      const d = await postar("/api/construtora/suprimentos/difal-frete", {
        ...(calculo.fornecedorCnpj.trim() ? { fornecedorCnpj: calculo.fornecedorCnpj.trim() } : {}),
        ufOrigem: calculo.ufOrigem,
        valorMercadoriaCentavos: reaisParaCentavos(calculo.valor),
        importado: calculo.importado,
        ...(calculo.frete.trim() ? { valorFreteCentavos: reaisParaCentavos(calculo.frete) } : {}),
      });
      setResultado(d as ResultadoCalculo);
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "Falha no cálculo.");
    }
  };

  const gravarAliquota = async (e: React.FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    setAviso("");
    try {
      await postar("/api/construtora/fiscal/aliquotas-icms", {
        uf: novaAliquota.uf,
        aliquotaPct: Number(novaAliquota.aliquotaPct.replace(",", ".")),
        ...(novaAliquota.adicionalFcpPct.trim()
          ? { adicionalFcpPct: Number(novaAliquota.adicionalFcpPct.replace(",", ".")) }
          : {}),
        vigenteDesde: novaAliquota.vigenteDesde,
        norma: novaAliquota.norma,
        ...(novaAliquota.fonteUrl.trim() ? { fonteUrl: novaAliquota.fonteUrl.trim() } : {}),
      });
      setAviso(`Alíquota de ${novaAliquota.uf} gravada.`);
      await carregar();
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "Falha ao gravar a alíquota.");
    } finally {
      setOcupado(false);
    }
  };

  const enviarCnd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cnd.arquivo) {
      setAviso("Selecione o arquivo da certidão emitida no portal da SEFAZ-MT.");
      return;
    }
    setOcupado(true);
    setAviso("");
    try {
      const conteudoBase64 = await lerArquivoBase64(cnd.arquivo);
      const cnpj = cnd.cnpj.replace(/[^0-9A-Za-z]/g, "");
      const d = await postar(`/api/construtora/fornecedores/${encodeURIComponent(cnpj)}/certidoes`, {
        ...(cnd.numero.trim() ? { numero: cnd.numero.trim() } : {}),
        validaAte: cnd.validaAte,
        arquivo: { nome: cnd.arquivo.name, mime: cnd.arquivo.type, conteudoBase64 },
      });
      setAviso(`Certidão registrada (SHA-256 ${String(d.certidao.arquivo.sha256).slice(0, 12)}…).`);
      setCnd({ cnpj: "", numero: "", validaAte: "", arquivo: null });
      await carregar();
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "Falha ao registrar a certidão.");
    } finally {
      setOcupado(false);
    }
  };

  const abrirArquivo = async (id: string) => {
    const r = await fetch(`/api/construtora/certidoes/${encodeURIComponent(id)}/arquivo`, { headers: cabecalhos() });
    if (!r.ok) {
      setAviso("Arquivo da certidão indisponível.");
      return;
    }
    // Baixa o arquivo em vez de abri-lo na origem da plataforma.
    const url = URL.createObjectURL(await r.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = `certidao-${id}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {aviso && <div style={{ color: "#1e3a8a", fontSize: "13px" }}>{aviso}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
        <form onSubmit={calcular} style={cartao}>
          <strong style={{ fontSize: "14px", display: "flex", gap: "6px", alignItems: "center" }}>
            <Truck size={16} /> DIFAL e custo entregue em MT
          </strong>
          <input
            style={campo}
            placeholder="CNPJ do fornecedor (opcional, para ver a CND)"
            value={calculo.fornecedorCnpj}
            onChange={(e) => setCalculo({ ...calculo, fornecedorCnpj: e.target.value })}
          />
          <select
            style={campo}
            value={calculo.ufOrigem}
            onChange={(e) => setCalculo({ ...calculo, ufOrigem: e.target.value })}
            aria-label="UF de origem"
          >
            {UFS.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
          <input
            style={campo}
            inputMode="decimal"
            required
            placeholder="Valor da mercadoria (R$)"
            value={calculo.valor}
            onChange={(e) => setCalculo({ ...calculo, valor: e.target.value })}
          />
          <input
            style={campo}
            inputMode="decimal"
            placeholder="Frete da cotação (R$, opcional)"
            value={calculo.frete}
            onChange={(e) => setCalculo({ ...calculo, frete: e.target.value })}
          />
          <label style={{ fontSize: "12px", display: "flex", gap: "6px", alignItems: "center" }}>
            <input
              type="checkbox"
              checked={calculo.importado}
              onChange={(e) => setCalculo({ ...calculo, importado: e.target.checked })}
            />
            Mercadoria importada (4%)
          </label>
          <button type="submit" style={botao}>
            Calcular
          </button>
          {resultado && (
            <div style={{ fontSize: "13px", display: "flex", flexDirection: "column", gap: "4px" }}>
              {resultado.difal.disponivel ? (
                <>
                  <span>
                    DIFAL {resultado.difal.difalPct}% (interna {resultado.difal.aliquotaInternaPct}%
                    {resultado.difal.adicionalFcpPct ? ` + FCP ${resultado.difal.adicionalFcpPct}%` : ""} −
                    interestadual {resultado.difal.aliquotaInterestadualPct}%):{" "}
                    <strong>{brl(resultado.difal.valorDifalCentavos)}</strong>
                  </span>
                  {resultado.difal.vigencia && (
                    <span style={{ fontSize: "12px", color: "#475569" }}>
                      Alíquota vigente desde {resultado.difal.vigencia.vigenteDesde} — {resultado.difal.vigencia.norma}
                    </span>
                  )}
                </>
              ) : (
                <span style={{ color: "#92400e" }}>{resultado.difal.motivo}</span>
              )}
              <span>
                Frete:{" "}
                {resultado.frete.valorCentavos === null ? resultado.frete.mensagem : brl(resultado.frete.valorCentavos)}
              </span>
              <span>
                Custo entregue:{" "}
                <strong>
                  {resultado.custoEntregueCentavos === null ? "não calculado" : brl(resultado.custoEntregueCentavos)}
                </strong>
              </span>
              {resultado.cndEstadual && (
                <span style={{ color: COR_SITUACAO[resultado.cndEstadual.situacao] }}>
                  CND estadual: {ROTULO_SITUACAO_CND[resultado.cndEstadual.situacao]} — {resultado.cndEstadual.mensagem}
                </span>
              )}
            </div>
          )}
        </form>

        <form onSubmit={enviarCnd} style={cartao}>
          <strong style={{ fontSize: "14px", display: "flex", gap: "6px", alignItems: "center" }}>
            <FileCheck size={16} /> Registrar CND estadual (SEFAZ-MT)
          </strong>
          <span style={{ fontSize: "12px", color: "#475569" }}>
            A SEFAZ-MT não oferece consulta pública por API. Emita a certidão em{" "}
            <a href="https://www.sefaz.mt.gov.br/cnd/" target="_blank" rel="noreferrer">
              sefaz.mt.gov.br/cnd
            </a>{" "}
            e envie o arquivo: guardamos validade e SHA-256.
          </span>
          <input
            style={campo}
            required
            placeholder="CNPJ do fornecedor"
            value={cnd.cnpj}
            onChange={(e) => setCnd({ ...cnd, cnpj: e.target.value })}
          />
          <input
            style={campo}
            placeholder="Número da certidão (opcional)"
            value={cnd.numero}
            onChange={(e) => setCnd({ ...cnd, numero: e.target.value })}
          />
          <label style={{ fontSize: "12px" }}>
            Válida até
            <input
              style={{ ...campo, width: "100%" }}
              type="date"
              required
              value={cnd.validaAte}
              onChange={(e) => setCnd({ ...cnd, validaAte: e.target.value })}
            />
          </label>
          <input
            style={campo}
            type="file"
            accept="application/pdf,image/png,image/jpeg"
            required
            onChange={(e) => setCnd({ ...cnd, arquivo: e.target.files?.[0] ?? null })}
          />
          <button type="submit" style={botao} disabled={ocupado}>
            Registrar certidão
          </button>
        </form>
      </div>

      <div style={cartao}>
        <strong style={{ fontSize: "14px" }}>Certidões registradas</strong>
        {certidoes.length === 0 ? (
          <span style={{ fontSize: "13px", color: "#64748b" }}>Nenhuma certidão registrada.</span>
        ) : (
          <table style={{ width: "100%", fontSize: "12px", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left" }}>
                <th>Fornecedor</th>
                <th>Válida até</th>
                <th>Situação</th>
                <th>SHA-256</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {certidoes.map((c) => (
                <tr key={c.id}>
                  <td>{c.fornecedorCnpj}</td>
                  <td>{c.validaAte}</td>
                  <td style={{ color: COR_SITUACAO[c.situacao] }}>
                    {ROTULO_SITUACAO_CND[c.situacao]}
                    {c.situacao !== "vencida" ? ` (${c.diasRestantes} dias)` : ""}
                  </td>
                  <td style={{ fontFamily: "monospace" }}>{c.arquivo.sha256.slice(0, 16)}…</td>
                  <td>
                    <button
                      type="button"
                      style={{ ...botao, padding: "4px 8px" }}
                      onClick={() => void abrirArquivo(c.id)}
                    >
                      Ver arquivo
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
        <form onSubmit={gravarAliquota} style={cartao}>
          <strong style={{ fontSize: "14px" }}>Alíquota interna de ICMS (com vigência e norma)</strong>
          <select
            style={campo}
            value={novaAliquota.uf}
            onChange={(e) => setNovaAliquota({ ...novaAliquota, uf: e.target.value })}
            aria-label="UF"
          >
            {UFS.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
          <input
            style={campo}
            inputMode="decimal"
            required
            placeholder="Alíquota interna (%)"
            value={novaAliquota.aliquotaPct}
            onChange={(e) => setNovaAliquota({ ...novaAliquota, aliquotaPct: e.target.value })}
          />
          <input
            style={campo}
            inputMode="decimal"
            placeholder="Adicional FCP (%), só se a norma prevê"
            value={novaAliquota.adicionalFcpPct}
            onChange={(e) => setNovaAliquota({ ...novaAliquota, adicionalFcpPct: e.target.value })}
          />
          <label style={{ fontSize: "12px" }}>
            Vigente desde
            <input
              style={{ ...campo, width: "100%" }}
              type="date"
              required
              value={novaAliquota.vigenteDesde}
              onChange={(e) => setNovaAliquota({ ...novaAliquota, vigenteDesde: e.target.value })}
            />
          </label>
          <input
            style={campo}
            required
            placeholder="Norma (lei/decreto e artigo)"
            value={novaAliquota.norma}
            onChange={(e) => setNovaAliquota({ ...novaAliquota, norma: e.target.value })}
          />
          <input
            style={campo}
            type="url"
            placeholder="URL da norma (opcional)"
            value={novaAliquota.fonteUrl}
            onChange={(e) => setNovaAliquota({ ...novaAliquota, fonteUrl: e.target.value })}
          />
          <button type="submit" style={botao} disabled={ocupado}>
            Gravar alíquota
          </button>
        </form>
        <div style={cartao}>
          <strong style={{ fontSize: "14px" }}>Alíquotas gravadas</strong>
          {aliquotas.length === 0 ? (
            <span style={{ fontSize: "13px", color: "#64748b" }}>
              Nenhuma alíquota gravada: o DIFAL não é calculado até a equipe cadastrar a alíquota de MT.
            </span>
          ) : (
            aliquotas.map((a) => (
              <span key={`${a.uf}-${a.vigenteDesde}`} style={{ fontSize: "12px" }}>
                {a.uf}: {a.aliquotaPct}%{a.adicionalFcpPct ? ` + FCP ${a.adicionalFcpPct}%` : ""} desde {a.vigenteDesde}{" "}
                — {a.norma}
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
