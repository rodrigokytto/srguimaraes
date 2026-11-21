/**
 * Página do link de negociação (comprador ou proprietário). O link identifica a parte; a tela mostra só valores e
 * condições, nunca dados pessoais da outra parte. Respostas: aceitar (com assinatura simples), recusar ou contrapropor.
 */
import { useCallback, useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { SITE } from "../lib/api";

interface Versao {
  numero: number;
  lado: "comprador" | "proprietario";
  valor: number;
  forma: string;
  condicoes: string;
  validaAte: string;
  assinadoPor: string;
  em: string;
}
interface SinalPix {
  valorReais: number;
  status: "pendente" | "comprovado" | "confirmado" | "isento";
  chavePix: string;
  beneficiario: string;
  cidade: string;
  txid: string;
  pixCopiaECola: string;
  qrCodeUrl: string;
  geradoEm: string;
  comprovante?: {
    autenticacaoBancaria?: string;
    dataHora?: string;
    nomePagador?: string;
    em: string;
  } | null;
  confirmadoEm?: string | null;
  confirmadoPor?: string | null;
}
interface Visao {
  imovel: { codigo: string; titulo: string; precoAnunciado: number | null };
  voceE: "comprador" | "proprietario";
  status: string;
  suaVez: boolean;
  versoes: Versao[];
  aceite: { versao: number; assinadoPor: string; em: string; hashSha256: string } | null;
  sinal?: SinalPix | null;
  aviso: string;
}
const FORMAS: Record<string, string> = {
  a_vista: "À vista",
  financiamento: "Financiamento",
  permuta: "Permuta",
  outro: "Outra",
};
const reais = (v: number | null) =>
  v === null ? "—" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const STATUS: Record<string, string> = {
  aguardando_proprietario: "Aguardando o proprietário",
  aguardando_comprador: "Aguardando o comprador",
  aceita: "Proposta aceita",
  recusada: "Proposta recusada",
  expirada: "Proposta expirada",
};

export default function NegociacaoPublica() {
  const { token = "" } = useParams();
  const [busca] = useSearchParams();
  const site = busca.get("site") ?? SITE;
  const [v, setV] = useState<Visao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [concordo, setConcordo] = useState(false);
  const [contra, setContra] = useState({ valor: "", forma: "a_vista", condicoes: "" });
  const [autenticacaoPix, setAutenticacaoPix] = useState("");
  const [copiadoPix, setCopiadoPix] = useState(false);
  const [processandoPix, setProcessandoPix] = useState(false);
  const base = `/api/publico/negociacao/${encodeURIComponent(token)}`;
  const q = `?site=${encodeURIComponent(site)}`;

  const carregar = useCallback(async () => {
    const r = await fetch(`${base}${q}`);
    const j = (await r.json().catch(() => ({}))) as { negociacao?: Visao; erro?: string };
    if (r.ok && j.negociacao) setV(j.negociacao);
    else setErro(j.erro ?? "Link inválido ou expirado.");
  }, [base, q]);
  useEffect(() => {
    carregar();
  }, [carregar]);

  const enviar = async (corpo: Record<string, unknown>) => {
    setErro(null);
    const r = await fetch(`${base}/responder${q}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });
    const j = (await r.json().catch(() => ({}))) as { negociacao?: Visao; erro?: string };
    if (r.ok && j.negociacao) setV(j.negociacao);
    else setErro(j.erro ?? "Não foi possível enviar.");
  };

  const gerarSinalPix = async () => {
    setProcessandoPix(true);
    setErro(null);
    try {
      const r = await fetch(`${base}/gerar-sinal${q}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const j = (await r.json().catch(() => ({}))) as { negociacao?: Visao; erro?: string };
      if (r.ok && j.negociacao) setV(j.negociacao);
      else setErro(j.erro ?? "Não foi possível gerar o Pix do sinal.");
    } finally {
      setProcessandoPix(false);
    }
  };

  const enviarComprovantePix = async (e: React.FormEvent) => {
    e.preventDefault();
    if (autenticacaoPix.trim().length < 4) return;
    setProcessandoPix(true);
    setErro(null);
    try {
      const r = await fetch(`${base}/comprovar-sinal${q}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autenticacaoBancaria: autenticacaoPix.trim() }),
      });
      const j = (await r.json().catch(() => ({}))) as { negociacao?: Visao; erro?: string };
      if (r.ok && j.negociacao) {
        setV(j.negociacao);
        setAutenticacaoPix("");
      } else {
        setErro(j.erro ?? "Não foi possível registrar o comprovante do sinal.");
      }
    } finally {
      setProcessandoPix(false);
    }
  };

  const copiarCodigoPix = () => {
    if (!v?.sinal?.pixCopiaECola) return;
    navigator.clipboard.writeText(v.sinal.pixCopiaECola);
    setCopiadoPix(true);
    setTimeout(() => setCopiadoPix(false), 3000);
  };

  const ultima = v?.versoes.at(-1);
  return (
    <main
      style={{ maxWidth: 720, margin: "24px auto", padding: 16, fontFamily: "system-ui, sans-serif", color: "#0f172a" }}
    >
      <h1 style={{ fontSize: 22 }}>Negociação do imóvel</h1>
      {erro && <p style={{ color: "#b91c1c", fontWeight: 600 }}>{erro}</p>}
      {v && (
        <>
          <p>
            <strong>
              {v.imovel.codigo} · {v.imovel.titulo}
            </strong>
            <br />
            Preço anunciado: {reais(v.imovel.precoAnunciado)} · Você é o{" "}
            {v.voceE === "comprador" ? "comprador" : "proprietário"}
          </p>
          <p style={{ fontWeight: 700 }}>{STATUS[v.status] ?? v.status}</p>
          <ol>
            {v.versoes.map((x) => (
              <li key={x.numero} style={{ marginBottom: 8 }}>
                {x.lado === v.voceE ? "Sua" : "Da outra parte"}: <strong>{reais(x.valor)}</strong> ·{" "}
                {FORMAS[x.forma] ?? x.forma}
                {x.condicoes && <> · {x.condicoes}</>}
                <br />
                <small>
                  válida até {x.validaAte.split("-").reverse().join("/")} · assinada por {x.assinadoPor} em{" "}
                  {new Date(x.em).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}
                </small>
              </li>
            ))}
          </ol>
          {v.aceite && (
            <p>
              Aceite da versão {v.aceite.versao} por {v.aceite.assinadoPor} em{" "}
              {new Date(v.aceite.em).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}.
              <br />
              <small>Comprovante SHA-256: {v.aceite.hashSha256}</small>
            </p>
          )}

          {/* Seção Oficial de Sinal de Reserva por Pix (Arras) */}
          {v.sinal ? (
            <section
              style={{
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                padding: 16,
                margin: "16px 0",
                background: "#f8fafc",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h2 style={{ fontSize: 16, margin: 0, color: "#0f172a" }}>
                  Sinal de Reserva por Pix (Arras — Lei 10.406/2002)
                </h2>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: 999,
                    background:
                      v.sinal.status === "confirmado"
                        ? "#dcfce7"
                        : v.sinal.status === "comprovado"
                          ? "#e0f2fe"
                          : "#fef3c7",
                    color:
                      v.sinal.status === "confirmado"
                        ? "#166534"
                        : v.sinal.status === "comprovado"
                          ? "#0369a1"
                          : "#92400e",
                  }}
                >
                  {v.sinal.status === "confirmado"
                    ? "✓ Sinal Confirmado"
                    : v.sinal.status === "comprovado"
                      ? "⏳ Em Análise"
                      : "● Aguardando Pagamento"}
                </span>
              </div>

              <p style={{ margin: "4px 0 12px", fontSize: 14 }}>
                Valor do sinal: <strong style={{ fontSize: 18, color: "#0f766e" }}>{reais(v.sinal.valorReais)}</strong>{" "}
                · Beneficiário: <strong>{v.sinal.beneficiario}</strong> · Chave: <code>{v.sinal.chavePix}</code> ·
                Cidade: {v.sinal.cidade}
              </p>

              {v.sinal.status === "confirmado" ? (
                <div
                  style={{
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    color: "#065f46",
                    padding: 12,
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                >
                  <strong>Reserva Concluída!</strong> O sinal de {reais(v.sinal.valorReais)} foi recebido e conciliado
                  no Razão do ERP da imobiliária. O imóvel está reservado para a elaboração do contrato de compra e
                  venda.
                </div>
              ) : (
                <div>
                  <div
                    style={{
                      display: "flex",
                      gap: 16,
                      flexWrap: "wrap",
                      alignItems: "center",
                      background: "#fff",
                      padding: 12,
                      borderRadius: 6,
                      border: "1px solid #e2e8f0",
                      marginBottom: 12,
                    }}
                  >
                    <img
                      src={v.sinal.qrCodeUrl}
                      alt="QR Code Pix do Sinal"
                      style={{ width: 160, height: 160, border: "1px solid #cbd5e1", borderRadius: 6 }}
                    />
                    <div style={{ flex: 1, minWidth: 240 }}>
                      <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>
                        Pix Copia e Cola (pague no app de qualquer banco)
                      </label>
                      <textarea
                        readOnly
                        value={v.sinal.pixCopiaECola}
                        style={{
                          width: "100%",
                          height: 70,
                          fontSize: 11,
                          fontFamily: "monospace",
                          padding: 6,
                          border: "1px solid #cbd5e1",
                          borderRadius: 4,
                          background: "#f1f5f9",
                          resize: "none",
                        }}
                      />
                      <button
                        type="button"
                        onClick={copiarCodigoPix}
                        style={{
                          marginTop: 6,
                          padding: "6px 12px",
                          background: copiadoPix ? "#16a34a" : "#0f766e",
                          color: "#fff",
                          border: "none",
                          borderRadius: 4,
                          cursor: "pointer",
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {copiadoPix ? "✓ Código Pix Copiado!" : "Copiar Código Pix"}
                      </button>
                    </div>
                  </div>

                  {v.sinal.comprovante ? (
                    <p style={{ fontSize: 13, color: "#0369a1", margin: 0 }}>
                      Comprovante enviado: Autenticação bancária{" "}
                      <strong>{v.sinal.comprovante.autenticacaoBancaria}</strong> em{" "}
                      {new Date(v.sinal.comprovante.em).toLocaleString("pt-BR")}. A imobiliária está conferindo a baixa.
                    </p>
                  ) : v.voceE === "comprador" ? (
                    <form onSubmit={enviarComprovantePix} style={{ marginTop: 10 }}>
                      <label style={{ display: "block", fontSize: 13, marginBottom: 6 }}>
                        Já pagou o Pix? Informe a autenticação bancária ou código da transação para agilizar a baixa:
                        <input
                          type="text"
                          placeholder="Ex.: E12345678202611211234abcd5678"
                          value={autenticacaoPix}
                          onChange={(e) => setAutenticacaoPix(e.target.value)}
                          style={{ display: "block", width: "100%", padding: 8, marginTop: 4 }}
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={processandoPix || autenticacaoPix.trim().length < 4}
                        style={{
                          padding: "6px 12px",
                          background: "#0f766e",
                          color: "#fff",
                          border: "none",
                          borderRadius: 4,
                          cursor: "pointer",
                          fontSize: 12,
                        }}
                      >
                        {processandoPix ? "Enviando..." : "Confirmar Envio do Pagamento"}
                      </button>
                    </form>
                  ) : null}
                </div>
              )}
            </section>
          ) : v.status === "aceita" && v.voceE === "comprador" ? (
            <section
              style={{
                border: "1px dashed #0d9488",
                borderRadius: 8,
                padding: 16,
                margin: "16px 0",
                background: "#f0fdfa",
              }}
            >
              <h3 style={{ fontSize: 15, margin: "0 0 6px", color: "#0f766e" }}>
                Proposta Aceita! Deseja pagar o sinal de reserva via Pix?
              </h3>
              <p style={{ fontSize: 13, color: "#334155", margin: "0 0 10px" }}>
                Garanta a preferência e reserva do imóvel com a emissão do QR Code Pix de sinal (5% arras
                regulamentares).
              </p>
              <button
                type="button"
                onClick={gerarSinalPix}
                disabled={processandoPix}
                style={{
                  padding: "8px 14px",
                  background: "#0f766e",
                  color: "#fff",
                  border: "none",
                  borderRadius: 6,
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                {processandoPix ? "Gerando..." : "Gerar QR Code Pix do Sinal"}
              </button>
            </section>
          ) : null}

          {v.suaVez && ultima && (
            <section style={{ borderTop: "1px solid #e2e8f0", paddingTop: 12 }}>
              <label style={{ display: "block", marginBottom: 8 }}>
                Seu nome completo (assinatura)
                <input
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  style={{ display: "block", width: "100%", padding: 8 }}
                />
              </label>
              <label style={{ display: "block", fontSize: 14, marginBottom: 8 }}>
                <input type="checkbox" checked={concordo} onChange={(e) => setConcordo(e.target.checked)} /> Li a
                proposta de {reais(ultima.valor)} e concordo em aceitá-la com assinatura eletrônica simples.
              </label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  disabled={!concordo || nome.trim().length < 3}
                  onClick={() => enviar({ acao: "aceitar", nome, concordo: true })}
                >
                  Aceitar
                </button>
                <button
                  type="button"
                  disabled={nome.trim().length < 3}
                  onClick={() => enviar({ acao: "recusar", nome })}
                >
                  Recusar
                </button>
              </div>
              <h2 style={{ fontSize: 16, marginTop: 16 }}>Ou faça uma contraproposta</h2>
              <label style={{ display: "block" }}>
                Valor (R$)
                <input
                  value={contra.valor}
                  onChange={(e) => setContra({ ...contra, valor: e.target.value })}
                  style={{ display: "block", padding: 8 }}
                />
              </label>
              <label style={{ display: "block" }}>
                Forma de pagamento
                <select
                  value={contra.forma}
                  onChange={(e) => setContra({ ...contra, forma: e.target.value })}
                  style={{ display: "block", padding: 8 }}
                >
                  {Object.entries(FORMAS).map(([k, r]) => (
                    <option key={k} value={k}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
              <label style={{ display: "block" }}>
                Condições
                <textarea
                  value={contra.condicoes}
                  maxLength={1000}
                  onChange={(e) => setContra({ ...contra, condicoes: e.target.value })}
                  style={{ display: "block", width: "100%" }}
                />
              </label>
              <button
                type="button"
                disabled={nome.trim().length < 3 || !contra.valor}
                onClick={() =>
                  enviar({
                    acao: "contrapropor",
                    nome,
                    valor: Number(contra.valor.replace(/\./g, "").replace(",", ".")),
                    forma: contra.forma,
                    condicoes: contra.condicoes,
                  })
                }
              >
                Enviar contraproposta
              </button>
            </section>
          )}
          <p style={{ fontSize: 12, color: "#64748b", marginTop: 16 }}>{v.aviso}</p>
        </>
      )}
    </main>
  );
}
