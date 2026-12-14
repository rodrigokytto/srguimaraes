import { FABRICANTES_NACIONAIS_HOMOLOGADOS } from "@plataforma/mod-construtora/fornecedores-nacionais";
import { Mail, MapPin, Phone, Search, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";

export default function AbaFornecedoresNacionais() {
  const [segmentoFiltro, setSegmentoFiltro] = useState<string>("TODOS");
  const [busca, setBusca] = useState("");

  const segmentosDisponiveis = useMemo(() => {
    const list = ["TODOS", "Aço", "Cimento", "Tubos", "Louças", "Porcelanato", "Tintas", "Elétrica", "Drywall"];
    return list;
  }, []);

  const fornecedoresFiltrados = useMemo(() => {
    return FABRICANTES_NACIONAIS_HOMOLOGADOS.filter((f) => {
      if (segmentoFiltro !== "TODOS") {
        const seg = segmentoFiltro.toLowerCase();
        const bateu =
          f.segmento.toLowerCase().includes(seg) ||
          f.linhasPrincipais.some((l) => l.toLowerCase().includes(seg)) ||
          f.nomeFabricante.toLowerCase().includes(seg);
        if (!bateu) return false;
      }
      if (busca) {
        const b = busca.toLowerCase();
        return (
          f.nomeFabricante.toLowerCase().includes(b) ||
          f.marcasComerciais.some((m) => m.toLowerCase().includes(b)) ||
          f.segmento.toLowerCase().includes(b) ||
          f.sedeFabril.toLowerCase().includes(b)
        );
      }
      return true;
    });
  }, [segmentoFiltro, busca]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 16 }}>
      {/* Banner Superior */}
      <div
        style={{
          background: "linear-gradient(135deg, #0F2036 0%, #1e293b 100%)",
          color: "white",
          borderRadius: 12,
          padding: 20,
          border: "1px solid #334155",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span
              style={{
                background: "#f97316",
                color: "white",
                fontSize: 11,
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 4,
              }}
            >
              PARCERIAS DIRETAS B2B COM A INDÚSTRIA NACIONAL
            </span>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>
              {FABRICANTES_NACIONAIS_HOMOLOGADOS.length} Indústrias Tier-1 Homologadas
            </span>
          </div>
          <h3 style={{ margin: "0 0 6px 0", fontSize: 20, fontWeight: 700 }}>
            Rede de Fabricantes & Fornecedores Nacionais Homologados
          </h3>
          <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", maxWidth: 780, lineHeight: 1.5 }}>
            Acordo comercial corporativo direto da fábrica com faturamento 28 a 90 dias, entrega CIF no canteiro de
            obras em Tangará da Serra / MT e demais estados, e conformidade rigorosa com o PBQP-H e normas da ABNT.
          </p>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div
        style={{
          background: "white",
          borderRadius: 12,
          padding: 16,
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 14,
        }}
      >
        <div style={{ position: "relative", minWidth: 280, flex: 1 }}>
          <Search
            size={16}
            style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
          />
          <input
            type="text"
            placeholder="Buscar por fabricante, marca, produto ou sede fabril..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 10px 8px 34px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              fontSize: 13,
            }}
          />
        </div>

        {/* Filtro por Segmento */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {segmentosDisponiveis.map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setSegmentoFiltro(seg)}
              style={{
                padding: "6px 12px",
                borderRadius: 6,
                border: "1px solid",
                borderColor: segmentoFiltro === seg ? "#f97316" : "#cbd5e1",
                background: segmentoFiltro === seg ? "#fff7ed" : "white",
                color: segmentoFiltro === seg ? "#c2410c" : "#475569",
                fontWeight: segmentoFiltro === seg ? 700 : 500,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {seg}
            </button>
          ))}
        </div>
      </div>

      {/* Grid de Fabricantes */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
          gap: 20,
        }}
      >
        {fornecedoresFiltrados.map((fab) => (
          <div
            key={fab.id}
            style={{
              background: "white",
              borderRadius: 12,
              padding: 20,
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              {/* Header do Card */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#f97316", textTransform: "uppercase" }}>
                    {fab.segmento}
                  </div>
                  <h4 style={{ margin: "2px 0 6px 0", fontSize: 17, fontWeight: 800, color: "#0F2036" }}>
                    {fab.nomeFabricante}
                  </h4>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "#64748b" }}>
                    <MapPin size={13} color="#94a3b8" /> Sede: {fab.sedeFabril}
                  </div>
                </div>
                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#059669",
                    padding: "3px 8px",
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <ShieldCheck size={13} /> Homologado
                </span>
              </div>

              {/* Marcas Homologadas */}
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Marcas Comerciais:
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  {fab.marcasComerciais.map((m) => (
                    <span
                      key={m}
                      style={{
                        background: "#f1f5f9",
                        color: "#1e293b",
                        fontSize: 11,
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: 4,
                      }}
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              {/* Linhas Principais */}
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Linhas Técnicas Principais:
                </div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: "#334155", lineHeight: 1.4 }}>
                  {fab.linhasPrincipais.slice(0, 3).map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </div>

              {/* Normas ABNT */}
              <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 4 }}>
                {fab.normasAbntCertificadas.map((norma) => (
                  <span
                    key={norma}
                    style={{
                      background: "#e0f2fe",
                      color: "#0369a1",
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "1px 6px",
                      borderRadius: 4,
                    }}
                  >
                    {norma}
                  </span>
                ))}
              </div>

              {/* Condições Comerciais */}
              <div
                style={{
                  marginTop: 14,
                  padding: 10,
                  background: "#f8fafc",
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: "#64748b" }}>Modalidade Logística:</span>
                  <span style={{ fontWeight: 700, color: "#0F2036" }}>{fab.modalidadeLogisticaPadrao}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: "#64748b" }}>Carga Mínima Fechada:</span>
                  <span style={{ fontWeight: 600, color: "#0F2036", textAlign: "right" }}>
                    {fab.pedidoMinimoCargaFechada}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Prazo Entrega MT (Centro-Oeste):</span>
                  <span style={{ fontWeight: 700, color: "#c2410c" }}>
                    {fab.prazoMedioEntregaDias.centroOeste} dias úteis
                  </span>
                </div>
              </div>
            </div>

            {/* Rodapé do Card: Contato Grandes Obras */}
            <div
              style={{
                marginTop: 16,
                paddingTop: 12,
                borderTop: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 12,
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: "#0F2036" }}>{fab.contatoGrandesContas.departamento}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#64748b", marginTop: 2 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                    <Mail size={12} /> {fab.contatoGrandesContas.email}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                    <Phone size={12} /> {fab.contatoGrandesContas.telefone}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
