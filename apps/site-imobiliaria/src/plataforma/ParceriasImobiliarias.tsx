import { CheckCircle2, Handshake, Share2 } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";

interface Corretor {
  id: string;
  nome: string;
  creci: string;
  telefone: string;
  email: string;
  cidade: string;
  chavePix: string;
  taxaSplitPadrao: number;
  imoveisEmParceria: number;
  vendasFechadas: number;
  status: string;
}

interface ImovelParceria {
  id: string;
  imovelCodigo: string;
  titulo: string;
  valor: number;
  comissaoTotal: number;
  splitCaptadorPct: number;
  splitVendedorPct: number;
  corretorCaptador: string;
  corretorParceiroVendedor?: string;
  status: string;
  dataLiberacao: string;
}

export function ParceriasImobiliarias() {
  const [corretores, setCorretores] = useState<Corretor[]>([]);
  const [imoveis, setImoveis] = useState<ImovelParceria[]>([]);
  const [abaAtiva, setAbaAtiva] = useState<"imoveis" | "corretores" | "termo">("imoveis");
  const [mensagem, setMensagem] = useState("");
  const [novoCorretor, setNovoCorretor] = useState({ nome: "", creci: "", telefone: "", email: "", split: 50 });
  const [codigoCompartilhar, setCodigoCompartilhar] = useState("CS1042");

  const carregarDados = useCallback(async () => {
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/mercado/parcerias", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.ok) {
        setCorretores(data.corretores || []);
        setImoveis(data.imoveisCompartilhados || []);
      }
    } catch (err) {
      console.error("Erro ao carregar parcerias:", err);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const cadastrarCorretor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoCorretor.nome || !novoCorretor.creci) return;
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/mercado/parcerias/corretores", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...novoCorretor,
          taxaSplitPadrao: novoCorretor.split,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setCorretores((prev) => [...prev, data.corretor]);
        setMensagem(`Corretor ${novoCorretor.nome} cadastrado com sucesso na Rede de Parcerias!`);
        setNovoCorretor({ nome: "", creci: "", telefone: "", email: "", split: 50 });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const compartilharImovelServidor = async () => {
    if (!codigoCompartilhar.trim()) return;
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/mercado/parcerias/compartilhar-imovel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          imovelCodigo: codigoCompartilhar.trim().toUpperCase(),
          splitCaptadorPct: 50,
          splitVendedorPct: 50,
        }),
      });
      const data = await res.json();
      if (data.ok && data.item) {
        setImoveis((prev) => [data.item, ...prev]);
        setMensagem(data.mensagem || `Imóvel ${codigoCompartilhar} compartilhado na rede!`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Cabeçalho */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: 0,
              color: "#0f172a",
            }}
          >
            <Handshake style={{ color: "#2563eb" }} />
            Rede de Parcerias & Co-corretagem
          </h1>
          <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
            Compartilhamento de imóveis entre corretores parceiros, divisão de comissão regulamentada e termos de
            co-corretagem (Art. 728 CC).
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <input
            type="text"
            value={codigoCompartilhar}
            onChange={(e) => setCodigoCompartilhar(e.target.value)}
            placeholder="Código (ex: CS1042)"
            style={{
              padding: "8px 10px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              fontSize: "12px",
              width: "120px",
            }}
          />
          <button
            type="button"
            onClick={compartilharImovelServidor}
            style={{
              padding: "8px 14px",
              background: "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "6px",
              fontWeight: "600",
              fontSize: "12px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Share2 size={14} /> Disponibilizar Imóvel p/ Co-corretagem
          </button>
        </div>
      </div>

      {mensagem && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 size={18} />
          <span>{mensagem}</span>
        </div>
      )}

      {/* Abas */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #e2e8f0", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setAbaAtiva("imoveis")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: abaAtiva === "imoveis" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            fontWeight: abaAtiva === "imoveis" ? "600" : "normal",
            color: abaAtiva === "imoveis" ? "#2563eb" : "#64748b",
            cursor: "pointer",
          }}
        >
          Imóveis em Co-corretagem ({imoveis.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("corretores")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: abaAtiva === "corretores" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            fontWeight: abaAtiva === "corretores" ? "600" : "normal",
            color: abaAtiva === "corretores" ? "#2563eb" : "#64748b",
            cursor: "pointer",
          }}
        >
          Corretores Parceiros ({corretores.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("termo")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: abaAtiva === "termo" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            fontWeight: abaAtiva === "termo" ? "600" : "normal",
            color: abaAtiva === "termo" ? "#2563eb" : "#64748b",
            cursor: "pointer",
          }}
        >
          Termo Oficial de Co-corretagem
        </button>
      </div>

      {/* Conteúdo Aba Imóveis */}
      {abaAtiva === "imoveis" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: "16px" }}>
          {imoveis.map((im) => (
            <div
              key={im.id}
              style={{
                background: "#ffffff",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                padding: "16px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}
              >
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "bold",
                    background: "#e0f2fe",
                    color: "#0369a1",
                    padding: "2px 6px",
                    borderRadius: "4px",
                  }}
                >
                  {im.imovelCodigo}
                </span>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "600",
                    padding: "2px 8px",
                    borderRadius: "10px",
                    background: im.status === "disponivel" ? "#dcfce7" : "#fef3c7",
                    color: im.status === "disponivel" ? "#166534" : "#92400e",
                  }}
                >
                  {im.status === "disponivel" ? "Disponível para Parceria" : "Proposta em Análise"}
                </span>
              </div>

              <h3 style={{ fontSize: "15px", fontWeight: "bold", color: "#0f172a", margin: "0 0 8px 0" }}>
                {im.titulo}
              </h3>

              <div style={{ fontSize: "16px", fontWeight: "bold", color: "#16a34a", marginBottom: "12px" }}>
                R$ {im.valor.toLocaleString("pt-BR")},00
              </div>

              <div
                style={{
                  background: "#f8fafc",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  marginBottom: "12px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span style={{ color: "#64748b" }}>Comissão Estimada (6%):</span>
                  <strong>R$ {im.comissaoTotal.toLocaleString("pt-BR")},00</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#2563eb", fontWeight: "600" }}>
                  <span>Split Parceria:</span>
                  <span>
                    Captador {im.splitCaptadorPct}% / Vendedor {im.splitVendedorPct}%
                  </span>
                </div>
              </div>

              <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "12px" }}>
                Captador Responsável: <strong>{im.corretorCaptador}</strong>
              </div>

              <button
                type="button"
                onClick={() => {
                  const link = `${window.location.origin}/imovel/${im.imovelCodigo}?parceiro=co-corretagem`;
                  navigator.clipboard?.writeText(link).catch(() => {});
                  setMensagem(`Link exclusivo copiado para área de transferência: ${link}`);
                }}
                style={{
                  width: "100%",
                  padding: "8px",
                  background: "#eff6ff",
                  color: "#1d4ed8",
                  border: "1px solid #bfdbfe",
                  borderRadius: "6px",
                  fontWeight: "600",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                Gerar Link Exclusivo para Parceiro
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Conteúdo Aba Corretores */}
      {abaAtiva === "corretores" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "20px" }}>
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "16px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "12px" }}>Corretores Cadastrados</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {corretores.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: "600", fontSize: "14px", color: "#0f172a" }}>{c.nome}</div>
                    <div style={{ fontSize: "12px", color: "#2563eb", fontWeight: "500" }}>
                      {c.creci} • {c.cidade}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                      WhatsApp: {c.telefone} | Pix: {c.chavePix}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: "bold",
                        background: "#ecfdf5",
                        color: "#065f46",
                        padding: "4px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      Split Padrão: {c.taxaSplitPadrao}%
                    </span>
                    <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                      {c.imoveisEmParceria} imóveis • {c.vendasFechadas} vendas
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Form Novo Corretor */}
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "16px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "600", marginBottom: "12px" }}>Cadastrar Corretor Parceiro</h3>
            <form onSubmit={cadastrarCorretor} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "bold", color: "#475569" }}>Nome Completo:</label>
                <input
                  type="text"
                  value={novoCorretor.nome}
                  onChange={(e) => setNovoCorretor({ ...novoCorretor, nome: e.target.value })}
                  placeholder="Nome do Corretor"
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "bold", color: "#475569" }}>Nº do CRECI:</label>
                <input
                  type="text"
                  value={novoCorretor.creci}
                  onChange={(e) => setNovoCorretor({ ...novoCorretor, creci: e.target.value })}
                  placeholder="Ex: CRECI-MT 12345"
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "bold", color: "#475569" }}>Telefone WhatsApp:</label>
                <input
                  type="text"
                  value={novoCorretor.telefone}
                  onChange={(e) => setNovoCorretor({ ...novoCorretor, telefone: e.target.value })}
                  placeholder="+55 (65) 99999-0000"
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "bold", color: "#475569" }}>Split Padrão (%):</label>
                <input
                  type="number"
                  value={novoCorretor.split}
                  onChange={(e) => setNovoCorretor({ ...novoCorretor, split: parseInt(e.target.value, 10) })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <button
                type="submit"
                style={{
                  marginTop: "8px",
                  padding: "10px",
                  background: "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                Cadastrar Parceiro
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Conteúdo Aba Termo */}
      {abaAtiva === "termo" && (
        <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "24px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
              borderBottom: "1px solid #e2e8f0",
              paddingBottom: "12px",
            }}
          >
            <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: 0 }}>
              Termo Oficial de Parceria e Co-corretagem Imobiliária (Modelo Padrão COFECI/CRECI)
            </h3>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                padding: "6px 12px",
                background: "#f1f5f9",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              Imprimir Termo
            </button>
          </div>

          <div
            style={{
              fontSize: "13px",
              lineHeight: "1.6",
              color: "#334155",
              background: "#f8fafc",
              padding: "20px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
            }}
          >
            <p style={{ textAlign: "center", fontWeight: "bold", fontSize: "14px", marginBottom: "16px" }}>
              INSTRUMENTO PARTICULAR DE CO-CORRETAGEM IMOBILIÁRIA E PARTILHA DE HONORÁRIOS
            </p>
            <p>
              Pelo presente instrumento, de um lado <strong>CASA NOVA IMÓVEIS E CONSTRUTORA LTDA</strong>, pessoa
              jurídica de direito privado, inscrita no CNPJ sob o nº 31.442.890/0001-92, CRECI J 6949, com sede em
              Tangará da Serra/MT, neste ato representada por seu responsável técnico <strong>Rodrigo Gonçalves</strong>
              ; e de outro lado o(a) <strong>CORRETOR(A) PARCEIRO(A)</strong> devidamente inscrito(a) no CRECI;
            </p>
            <p>
              <strong>CLÁUSULA PRIMEIRA - DO OBJETO:</strong> O presente termo tem por finalidade regular a atuação
              conjunta em regime de co-corretagem imobiliária na aproximação, intermediação e conclusão de negócios
              imobiliários, nos estritos termos do Art. 728 do Código Civil Brasileiro e da Resolução COFECI nº 326/92.
            </p>
            <p>
              <strong>CLÁUSULA SEGUNDA - DA DIVISÃO DE HONORÁRIOS (SPLIT):</strong> Pela conclusão do negócio com êxito,
              a comissão total legalmente auferida (6% sobre o valor da alienação) será partilhada na proporção de{" "}
              <strong>50% (cinquenta por cento)</strong> para o Corretor Captador e{" "}
              <strong>50% (cinquenta por cento)</strong> para o Corretor Vendedor que apresentou o comprador.
            </p>
            <p>
              <strong>CLÁUSULA TERCEIRA - DA ÉTICA E NÃO ALICIAMENTO:</strong> As partes comprometem-se a respeitar o
              sigilo das informações e a clientela apresentada, vedado qualquer contato direto ou aliciamento sem a
              prévia anuência por escrito da parte originária.
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "space-around",
                marginTop: "32px",
                paddingTop: "24px",
                borderTop: "1px dashed #cbd5e1",
              }}
            >
              <div style={{ textAlign: "center" }}>
                __________________________________________
                <br />
                <strong>Casa Nova Imóveis & Construtora</strong>
                <br />
                CRECI J 6949
              </div>
              <div style={{ textAlign: "center" }}>
                __________________________________________
                <br />
                <strong>Corretor(a) Parceiro(a)</strong>
                <br />
                CRECI-MT
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default ParceriasImobiliarias;
