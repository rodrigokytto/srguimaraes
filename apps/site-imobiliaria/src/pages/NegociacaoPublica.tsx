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
/** Sinal cobrado pelo provedor da imobiliária (Asaas); a confirmação chega pelo próprio provedor. */
export interface SinalCobranca {
  valorReais: number;
  status: "pendente" | "confirmado" | "cancelado";
  provedor: "asaas";
  pixCopiaECola: string;
  qrCodeUrl: string;
  faturaUrl: string;
  vencimento: string;
  confirmadoEm?: string | null;
}
interface Visao {
  imovel: { codigo: string; titulo: string; precoAnunciado: number | null };
  voceE: "comprador" | "proprietario";
  status: string;
  suaVez: boolean;
  versoes: Versao[];
  aceite: { versao: number; assinadoPor: string; em: string; hashSha256: string } | null;
  sinal?: SinalCobranca | null;
  sinalPrevistoReais?: number | null;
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
  const [pagador, setPagador] = useState({ nome: "", cpfCnpj: "" });
  const [processando, setProcessando] = useState(false);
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

  /** O comprador pede a cobrança do sinal combinado; CPF/CNPJ vai só ao provedor de cobrança. */
  const gerarSinal = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessando(true);
    setErro(null);
    try {
      const r = await fetch(`${base}/gerar-sinal${q}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: pagador.nome.trim(), cpfCnpj: pagador.cpfCnpj }),
      });
      const j = (await r.json().catch(() => ({}))) as { negociacao?: Visao; erro?: string };
      if (r.ok && j.negociacao) {
        setV(j.negociacao);
        setPagador({ nome: "", cpfCnpj: "" });
      } else setErro(j.erro ?? "Não foi possível gerar a cobrança do sinal.");
    } finally {
      setProcessando(false);
    }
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

          {v.sinal ? (
            <SinalNegociacao sinal={v.sinal} />
          ) : v.status === "aceita" && v.voceE === "comprador" ? (
            <section
              aria-label="Cobrança do sinal"
              style={{ border: "1px dashed #0d9488", borderRadius: 8, padding: 16, margin: "16px 0" }}
            >
              <h2 style={{ fontSize: 16, margin: "0 0 6px" }}>Sinal de reserva</h2>
              {v.sinalPrevistoReais ? (
                <form onSubmit={gerarSinal} style={{ display: "grid", gap: 8 }}>
                  <p style={{ margin: 0, fontSize: 14 }}>
                    Valor combinado: <strong>{reais(v.sinalPrevistoReais)}</strong>. A cobrança (Pix ou boleto) é
                    emitida pelo provedor de cobrança da imobiliária.
                  </p>
                  <label>
                    Nome de quem paga
                    <input
                      required
                      value={pagador.nome}
                      onChange={(e) => setPagador({ ...pagador, nome: e.target.value })}
                      style={{ display: "block", width: "100%", padding: 8 }}
                    />
                  </label>
                  <label>
                    CPF ou CNPJ de quem paga (vai só ao provedor de cobrança)
                    <input
                      required
                      inputMode="numeric"
                      autoComplete="off"
                      value={pagador.cpfCnpj}
                      onChange={(e) => setPagador({ ...pagador, cpfCnpj: e.target.value })}
                      style={{ display: "block", width: "100%", padding: 8 }}
                    />
                  </label>
                  <button type="submit" disabled={processando || pagador.nome.trim().length < 3}>
                    {processando ? "Gerando…" : "Gerar cobrança do sinal"}
                  </button>
                </form>
              ) : (
                <p style={{ margin: 0, fontSize: 14 }}>A imobiliária ainda não definiu o valor do sinal.</p>
              )}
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

const ROTULO_SINAL: Record<SinalCobranca["status"], string> = {
  pendente: "Aguardando pagamento",
  confirmado: "Pagamento confirmado pelo provedor",
  cancelado: "Cobrança cancelada",
};

/** Cobrança do sinal como o provedor devolveu: Pix copia e cola, QR Code e link da fatura. Sem chave Pix fixa. */
export function SinalNegociacao({ sinal }: { sinal: SinalCobranca }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <section
      aria-label="Sinal de reserva"
      style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 16, margin: "16px 0", background: "#f8fafc" }}
    >
      <h2 style={{ fontSize: 16, margin: "0 0 8px" }}>Sinal de reserva (arras, Código Civil art. 417)</h2>
      <p style={{ margin: "0 0 8px" }}>
        Valor: <strong>{reais(sinal.valorReais)}</strong> · {ROTULO_SINAL[sinal.status]} · vencimento{" "}
        {sinal.vencimento.split("-").reverse().join("/")} · cobrança pelo Asaas
      </p>
      {sinal.status === "confirmado" && (
        <p style={{ color: "#166534", fontWeight: 600 }}>
          Recebimento confirmado pelo provedor
          {sinal.confirmadoEm
            ? ` em ${new Date(sinal.confirmadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}`
            : ""}
          .
        </p>
      )}
      {sinal.status === "pendente" && (
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
          {sinal.qrCodeUrl && (
            <img src={sinal.qrCodeUrl} alt="QR Code Pix da cobrança do sinal" style={{ width: 160, height: 160 }} />
          )}
          <div style={{ flex: 1, minWidth: 240 }}>
            {sinal.pixCopiaECola && (
              <>
                <label style={{ fontSize: 12, fontWeight: 600, display: "block" }}>
                  Pix copia e cola
                  <textarea
                    readOnly
                    value={sinal.pixCopiaECola}
                    style={{ width: "100%", height: 70, fontSize: 11, fontFamily: "monospace" }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(sinal.pixCopiaECola).then(() => {
                      setCopiado(true);
                      setTimeout(() => setCopiado(false), 3000);
                    });
                  }}
                >
                  {copiado ? "Copiado" : "Copiar código Pix"}
                </button>
              </>
            )}
            {sinal.faturaUrl && (
              <p>
                <a href={sinal.faturaUrl} target="_blank" rel="noreferrer">
                  Abrir a fatura no provedor (Pix ou boleto)
                </a>
              </p>
            )}
            <p style={{ fontSize: 12, color: "#475569" }}>
              Não é preciso enviar comprovante: a confirmação chega pelo provedor de cobrança.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
