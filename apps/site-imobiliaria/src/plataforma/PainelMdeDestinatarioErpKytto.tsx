import {
  CheckCircle2,
  Clock,
  Download,
  FileCheck,
  Filter,
  Layers,
  PackageCheck,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelMdeDestinatarioErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export type TipoEventoMde = "210210" | "210200" | "210220" | "210240";

export interface NotaDestinadaMde {
  id: string;
  chaveAcesso: string;
  numero: string;
  serie: string;
  fornecedorNome: string;
  fornecedorCnpj: string;
  fornecedorCidadeUf: string;
  dataEmissao: string;
  valorTotal: number;
  icmsDestacado: number;
  statusSefaz: "autorizada" | "cancelada";
  statusManifestacao: "ciencia" | "confirmada" | "desconhecida" | "nao_realizada" | "aguardando";
  codigoEvento?: TipoEventoMde;
  protocoloEvento?: string;
  xmlDisponivel: boolean;
  statusEstoque: "pendente_entrada" | "incorporado_estoque";
  categoriaInsumo: string;
}

const NOTAS_DESTINADAS_PADRAO: NotaDestinadaMde[] = [
  {
    id: "mde-01",
    chaveAcesso: "512611012345670001905500100000008911002",
    numero: "891",
    serie: "1",
    fornecedorNome: "Votorantim Cimentos S/A (Filial Nobres MT)",
    fornecedorCnpj: "01.234.567/0001-90",
    fornecedorCidadeUf: "Nobres / MT",
    dataEmissao: "14/11/2026 09:30",
    valorTotal: 25140.0,
    icmsDestacado: 4273.8,
    statusSefaz: "autorizada",
    statusManifestacao: "confirmada",
    codigoEvento: "210200",
    protocoloEvento: "151261009876543",
    xmlDisponivel: true,
    statusEstoque: "incorporado_estoque",
    categoriaInsumo: "Cimento CP II e Argamassas",
  },
  {
    id: "mde-02",
    chaveAcesso: "512611445556660001125500100000008811003",
    numero: "88",
    serie: "1",
    fornecedorNome: "Sil Fios e Cabos Elétricos MT",
    fornecedorCnpj: "44.555.666/0001-12",
    fornecedorCidadeUf: "Cuiabá / MT",
    dataEmissao: "13/11/2026 14:15",
    valorTotal: 9850.0,
    icmsDestacado: 1674.5,
    statusSefaz: "autorizada",
    statusManifestacao: "confirmada",
    codigoEvento: "210200",
    protocoloEvento: "151261009876511",
    xmlDisponivel: true,
    statusEstoque: "incorporado_estoque",
    categoriaInsumo: "Condutores Elétricos & Disjuntores",
  },
  {
    id: "mde-03",
    chaveAcesso: "512611889990000001445500100000014211004",
    numero: "142",
    serie: "1",
    fornecedorNome: "Tigre Tubos e Conexões S/A",
    fornecedorCnpj: "88.999.000/0001-44",
    fornecedorCidadeUf: "Joinville / SC",
    dataEmissao: "14/11/2026 11:20",
    valorTotal: 4320.0,
    icmsDestacado: 518.4,
    statusSefaz: "autorizada",
    statusManifestacao: "ciencia",
    codigoEvento: "210210",
    protocoloEvento: "151261009876599",
    xmlDisponivel: true,
    statusEstoque: "pendente_entrada",
    categoriaInsumo: "Tubulação Soldável e Registros",
  },
  {
    id: "mde-04",
    chaveAcesso: "512611334445550001885500100000021511005",
    numero: "215",
    serie: "1",
    fornecedorNome: "Tangará Tintas & Impermeabilizantes",
    fornecedorCnpj: "33.444.555/0001-88",
    fornecedorCidadeUf: "Tangará da Serra / MT",
    dataEmissao: "14/11/2026 15:40",
    valorTotal: 3480.0,
    icmsDestacado: 591.6,
    statusSefaz: "autorizada",
    statusManifestacao: "aguardando",
    xmlDisponivel: false,
    statusEstoque: "pendente_entrada",
    categoriaInsumo: "Tintas Acrílicas e Solventes",
  },
  {
    id: "mde-05",
    chaveAcesso: "512611998887770001225500100000003411006",
    numero: "34",
    serie: "1",
    fornecedorNome: "Distribuidora Desconhecida de Peças EIRELI",
    fornecedorCnpj: "99.888.777/0001-22",
    fornecedorCidadeUf: "São Paulo / SP",
    dataEmissao: "11/11/2026 08:10",
    valorTotal: 18500.0,
    icmsDestacado: 1295.0,
    statusSefaz: "autorizada",
    statusManifestacao: "desconhecida",
    codigoEvento: "210220",
    protocoloEvento: "151261009876400",
    xmlDisponivel: false,
    statusEstoque: "pendente_entrada",
    categoriaInsumo: "Nota Indevida / Suposta Fraude",
  },
];

export default function PainelMdeDestinatarioErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelMdeDestinatarioErpKyttoProps) {
  const [notas, setNotas] = useState<NotaDestinadaMde[]>(NOTAS_DESTINADAS_PADRAO);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [sincronizandoDfe, setSincronizandoDfe] = useState(false);
  const [modalEvento, setModalEvento] = useState<{
    aberto: boolean;
    nota: NotaDestinadaMde | null;
    tipoEvento: TipoEventoMde;
    justificativa: string;
  }>({
    aberto: false,
    nota: null,
    tipoEvento: "210200",
    justificativa: "",
  });

  const kpis = useMemo(() => {
    const totalNotas = notas.length;
    const totalValor = notas.reduce((acc, n) => acc + n.valorTotal, 0);
    const totalConfirmadas = notas.filter((n) => n.statusManifestacao === "confirmada").length;
    const totalCiencia = notas.filter((n) => n.statusManifestacao === "ciencia").length;
    const totalAguardando = notas.filter((n) => n.statusManifestacao === "aguardando").length;
    const totalDesconhecidas = notas.filter((n) => n.statusManifestacao === "desconhecida").length;
    return {
      totalNotas,
      totalValor,
      totalConfirmadas,
      totalCiencia,
      totalAguardando,
      totalDesconhecidas,
    };
  }, [notas]);

  const sincronizarComSefaz = () => {
    setSincronizandoDfe(true);
    setTimeout(() => {
      setSincronizandoDfe(false);
      if (exibirToast) {
        exibirToast("Consulta DFe executada! 5 documentos sincronizados com a SEFAZ Nacional e SEFAZ-MT.");
      }
    }, 1400);
  };

  const abrirModalEvento = (nota: NotaDestinadaMde, tipoEvento: TipoEventoMde) => {
    setModalEvento({
      aberto: true,
      nota,
      tipoEvento,
      justificativa: tipoEvento === "210240" ? "Mercadoria não entregue pelo transportador" : "",
    });
  };

  const confirmarEnvioEvento = () => {
    if (!modalEvento.nota) return;
    const tipo = modalEvento.tipoEvento;
    const notaId = modalEvento.nota.id;

    let novoStatus: NotaDestinadaMde["statusManifestacao"] = "confirmada";
    let desc = "Confirmação da Operação (210200)";
    if (tipo === "210210") {
      novoStatus = "ciencia";
      desc = "Ciência da Emissão (210210)";
    } else if (tipo === "210220") {
      novoStatus = "desconhecida";
      desc = "Desconhecimento da Operação (210220)";
    } else if (tipo === "210240") {
      novoStatus = "nao_realizada";
      desc = "Operação não Realizada (210240)";
    }

    setNotas((atuais) =>
      atuais.map((n) => {
        if (n.id === notaId) {
          return {
            ...n,
            statusManifestacao: novoStatus,
            codigoEvento: tipo,
            protocoloEvento: `15126${Date.now().toString().slice(-10)}`,
            xmlDisponivel: tipo === "210210" || tipo === "210200",
            statusEstoque: tipo === "210200" ? "incorporado_estoque" : n.statusEstoque,
          };
        }
        return n;
      }),
    );

    setModalEvento({ aberto: false, nota: null, tipoEvento: "210200", justificativa: "" });
    if (exibirToast) {
      exibirToast(`Evento fiscal "${desc}" registrado com sucesso na SEFAZ-MT!`);
    }
  };

  const notasFiltradas = notas.filter((n) => {
    if (filtroStatus !== "todos" && n.statusManifestacao !== filtroStatus) return false;
    if (busca) {
      const b = busca.toLowerCase();
      return (
        n.fornecedorNome.toLowerCase().includes(b) ||
        n.numero.includes(b) ||
        n.chaveAcesso.includes(b) ||
        n.categoriaInsumo.toLowerCase().includes(b)
      );
    }
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* BANNER PRINCIPAL DO MD-E SEFAZ */}
      <div
        style={{
          background: "linear-gradient(135deg, #091e3a 0%, #0369a1 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          boxShadow: "0 10px 25px -5px rgba(9, 30, 58, 0.4)",
          border: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <span
                style={{
                  background: "rgba(16, 185, 129, 0.2)",
                  color: "#10b981",
                  border: "1px solid rgba(16, 185, 129, 0.4)",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: "11px",
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <ShieldCheck size={12} /> SEFAZ Nacional · WebService DFe v4.00
              </span>
              <span
                style={{
                  background: "rgba(56, 189, 248, 0.2)",
                  color: "#38bdf8",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: "11px",
                  fontWeight: 700,
                }}
              >
                Certificado A1 Ativo
              </span>
            </div>
            <h2 style={{ fontSize: "22px", fontWeight: 800, margin: "0 0 6px", letterSpacing: "-0.01em" }}>
              MD-e · Manifestação do Destinatário & Captura Automática de NF-e
            </h2>
            <p style={{ margin: 0, fontSize: "13px", color: "#cbd5e1", maxWidth: "780px", lineHeight: 1.5 }}>
              Monitoramento autônomo de todas as notas fiscais emitidas por fornecedores contra o CNPJ da empresa no
              Brasil. Emita Ciência da Emissão, Confirmação da Operação ou Desconhecimento de Notas Frias, baixando os
              XMLs oficiais para escrituração contábil e alimentação do estoque central.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button
              type="button"
              onClick={sincronizarComSefaz}
              disabled={sincronizandoDfe}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "#ffffff",
                color: "#091e3a",
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                fontWeight: 700,
                fontSize: 13,
                cursor: sincronizandoDfe ? "wait" : "pointer",
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              }}
            >
              <RefreshCw size={15} className={sincronizandoDfe ? "animate-spin" : ""} />
              {sincronizandoDfe ? "Consultando SEFAZ..." : "Consultar DFe SEFAZ"}
            </button>
          </div>
        </div>
      </div>

      {/* KPIS DE CONTROLE DO MD-E */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
        {[
          {
            label: "Notas Destinadas (Total)",
            valor: String(kpis.totalNotas),
            sub: `${reais(kpis.totalValor)} em compras`,
            icon: Layers,
            cor: "#0284c7",
            bg: "#f0f9ff",
          },
          {
            label: "Operação Confirmada (210200)",
            valor: String(kpis.totalConfirmadas),
            sub: "Mercadoria recebida e apta",
            icon: PackageCheck,
            cor: "#15803d",
            bg: "#f0fdf4",
          },
          {
            label: "Ciência da Emissão (210210)",
            valor: String(kpis.totalCiencia),
            sub: "XML completo disponível",
            icon: FileCheck,
            cor: "#6366f1",
            bg: "#eef2ff",
          },
          {
            label: "Aguardando Manifestação",
            valor: String(kpis.totalAguardando),
            sub: "Prazo regulamentar de 180 dias",
            icon: Clock,
            cor: "#d97706",
            bg: "#fffbeb",
          },
          {
            label: "Desconhecidas / Frias",
            valor: String(kpis.totalDesconhecidas),
            sub: "Proteção contra fraude fiscal",
            icon: ShieldAlert,
            cor: "#dc2626",
            bg: "#fef2f2",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              style={{
                background: "#ffffff",
                padding: "16px 18px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  {card.label}
                </span>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: card.bg,
                    color: card.cor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon size={16} />
                </div>
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>{card.valor}</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* FILTROS E BUSCA */}
      <div
        style={{
          background: "#ffffff",
          padding: "14px 18px",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 260 }}>
          <Search size={16} color="#94a3b8" />
          <input
            type="text"
            placeholder="Buscar por fornecedor, número da nota, insumo ou chave de acesso..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              fontSize: 13,
              color: "#1e293b",
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Filter size={15} color="#64748b" />
          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 12,
              fontWeight: 600,
              color: "#334155",
              background: "#f8fafc",
              cursor: "pointer",
            }}
          >
            <option value="todos">Todos os Status</option>
            <option value="confirmada">Operação Confirmada (210200)</option>
            <option value="ciencia">Ciência da Emissão (210210)</option>
            <option value="aguardando">Aguardando Manifestação</option>
            <option value="desconhecida">Desconhecimento da Operação</option>
            <option value="nao_realizada">Operação não Realizada</option>
          </select>
        </div>
      </div>

      {/* TABELA DE NOTAS DESTINADAS */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>DOCUMENTO / FORNECEDOR</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>CHAVE DE ACESSO / DATA</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>VALOR / ICMS</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>STATUS MANIFESTAÇÃO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>ESTOQUE / ALMOXARIFADO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>AÇÕES MD-E</th>
              </tr>
            </thead>
            <tbody>
              {notasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: "32px 16px", textAlign: "center", color: "#94a3b8" }}>
                    Nenhuma nota fiscal destinada localizada com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                notasFiltradas.map((n) => {
                  return (
                    <tr
                      key={n.id}
                      style={{
                        borderBottom: "1px solid #f1f5f9",
                        transition: "background 0.15s",
                      }}
                    >
                      {/* Documento / Fornecedor */}
                      <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 800,
                              background: "#0284c7",
                              color: "#ffffff",
                              padding: "2px 6px",
                              borderRadius: 4,
                            }}
                          >
                            NF-e {n.numero}
                          </span>
                          <span style={{ fontSize: 11, color: "#64748b" }}>Série {n.serie}</span>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>
                          {n.fornecedorNome}
                        </div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          CNPJ: {n.fornecedorCnpj} · {n.fornecedorCidadeUf}
                        </div>
                        <div style={{ fontSize: 11, color: "#0369a1", marginTop: 2, fontWeight: 600 }}>
                          Item: {n.categoriaInsumo}
                        </div>
                      </td>

                      {/* Chave de Acesso / Data */}
                      <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                        <div
                          style={{
                            fontFamily: "monospace",
                            fontSize: 11,
                            color: "#334155",
                            maxWidth: 240,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                          title={n.chaveAcesso}
                        >
                          {n.chaveAcesso}
                        </div>
                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Emitida em: {n.dataEmissao}</div>
                        {n.protocoloEvento && (
                          <div style={{ fontSize: 10, color: "#15803d", marginTop: 2, fontWeight: 600 }}>
                            Prot. SEFAZ: {n.protocoloEvento}
                          </div>
                        )}
                      </td>

                      {/* Valor / ICMS */}
                      <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                        <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{reais(n.valorTotal)}</div>
                        <div style={{ fontSize: 11, color: "#15803d", fontWeight: 600, marginTop: 2 }}>
                          ICMS Crédito: {reais(n.icmsDestacado)}
                        </div>
                      </td>

                      {/* Status Manifestação */}
                      <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                        {n.statusManifestacao === "confirmada" && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              background: "#dcfce7",
                              color: "#15803d",
                              padding: "4px 8px",
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            <CheckCircle2 size={13} /> Confirmada (210200)
                          </span>
                        )}
                        {n.statusManifestacao === "ciencia" && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              background: "#e0e7ff",
                              color: "#4338ca",
                              padding: "4px 8px",
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            <FileCheck size={13} /> Ciência da Emissão (210210)
                          </span>
                        )}
                        {n.statusManifestacao === "aguardando" && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              background: "#fef3c7",
                              color: "#b45309",
                              padding: "4px 8px",
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            <Clock size={13} /> Aguardando Decisão
                          </span>
                        )}
                        {n.statusManifestacao === "desconhecida" && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              background: "#fee2e2",
                              color: "#b91c1c",
                              padding: "4px 8px",
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            <ShieldAlert size={13} /> Desconhecimento (210220)
                          </span>
                        )}
                      </td>

                      {/* Estoque */}
                      <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                        {n.statusEstoque === "incorporado_estoque" ? (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              color: "#15803d",
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            <PackageCheck size={14} /> Incorporado (Bloco K)
                          </span>
                        ) : (
                          <span style={{ color: "#64748b", fontSize: 11 }}>Pendente de Entrada Física</span>
                        )}
                      </td>

                      {/* Ações */}
                      <td style={{ padding: "14px 16px", verticalAlign: "top", textAlign: "center" }}>
                        <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap" }}>
                          {n.statusManifestacao === "aguardando" && (
                            <>
                              <button
                                type="button"
                                onClick={() => abrirModalEvento(n, "210210")}
                                title="Emitir Ciência da Emissão para liberar download do XML"
                                style={{
                                  background: "#f0fdf4",
                                  color: "#166534",
                                  border: "1px solid #bbf7d0",
                                  padding: "5px 8px",
                                  borderRadius: 6,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Ciência (210210)
                              </button>
                              <button
                                type="button"
                                onClick={() => abrirModalEvento(n, "210200")}
                                title="Confirmar recebimento da mercadoria física"
                                style={{
                                  background: "#0284c7",
                                  color: "#ffffff",
                                  border: "none",
                                  padding: "5px 8px",
                                  borderRadius: 6,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Confirmar (210200)
                              </button>
                              <button
                                type="button"
                                onClick={() => abrirModalEvento(n, "210220")}
                                title="Registrar que desconhece esta operação / nota fria"
                                style={{
                                  background: "#fee2e2",
                                  color: "#dc2626",
                                  border: "1px solid #fecaca",
                                  padding: "5px 8px",
                                  borderRadius: 6,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Desconhecer
                              </button>
                            </>
                          )}

                          {n.statusManifestacao === "ciencia" && (
                            <button
                              type="button"
                              onClick={() => abrirModalEvento(n, "210200")}
                              style={{
                                background: "#15803d",
                                color: "#ffffff",
                                border: "none",
                                padding: "5px 10px",
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Confirmar Operação
                            </button>
                          )}

                          {n.xmlDisponivel && (
                            <button
                              type="button"
                              onClick={() => {
                                if (exibirToast) exibirToast(`Download do XML autorizado da NF-e ${n.numero}`);
                              }}
                              title="Baixar XML oficial assinado pela SEFAZ"
                              style={{
                                background: "#f8fafc",
                                border: "1px solid #cbd5e1",
                                padding: "5px 8px",
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                color: "#334155",
                              }}
                            >
                              <Download size={12} /> XML
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DE EVENTO FISCAL MD-E */}
      {modalEvento.aberto && modalEvento.nota && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              padding: 24,
              maxWidth: 520,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                Transmitir Evento MD-e para SEFAZ-MT
              </h3>
              <button
                type="button"
                onClick={() => setModalEvento({ aberto: false, nota: null, tipoEvento: "210200", justificativa: "" })}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, marginBottom: 16, fontSize: 13 }}>
              <div>
                <strong>NF-e:</strong> {modalEvento.nota.numero} · Série {modalEvento.nota.serie}
              </div>
              <div style={{ marginTop: 4 }}>
                <strong>Fornecedor:</strong> {modalEvento.nota.fornecedorNome}
              </div>
              <div style={{ marginTop: 4 }}>
                <strong>Valor:</strong> {reais(modalEvento.nota.valorTotal)}
              </div>
              <div
                style={{
                  marginTop: 6,
                  fontFamily: "monospace",
                  fontSize: 10,
                  color: "#64748b",
                  wordBreak: "break-all",
                }}
              >
                {modalEvento.nota.chaveAcesso}
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Tipo de Manifestação SEFAZ:
              </label>
              <select
                value={modalEvento.tipoEvento}
                onChange={(e) => setModalEvento({ ...modalEvento, tipoEvento: e.target.value as TipoEventoMde })}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#1e293b",
                }}
              >
                <option value="210200">210200 · Confirmação da Operação (Recebimento Concluído)</option>
                <option value="210210">210210 · Ciência da Emissão (Liberar XML para Análise)</option>
                <option value="210220">210220 · Desconhecimento da Operação (Nota Indevida/Fraude)</option>
                <option value="210240">210240 · Operação não Realizada (Recusa de Mercadoria)</option>
              </select>
            </div>

            {(modalEvento.tipoEvento === "210220" || modalEvento.tipoEvento === "210240") && (
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#dc2626", marginBottom: 6 }}>
                  Justificativa Obrigatória (mínimo 15 caracteres):
                </label>
                <textarea
                  rows={3}
                  value={modalEvento.justificativa}
                  onChange={(e) => setModalEvento({ ...modalEvento, justificativa: e.target.value })}
                  placeholder="Informe o motivo da recusa ou desconhecimento perante o Fisco Estadual..."
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid #fca5a5",
                    fontSize: 12,
                    boxSizing: "border-box",
                  }}
                />
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalEvento({ aberto: false, nota: null, tipoEvento: "210200", justificativa: "" })}
                style={{
                  padding: "9px 16px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarEnvioEvento}
                style={{
                  padding: "9px 18px",
                  borderRadius: 8,
                  border: "none",
                  background: "#091e3a",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Assinar A1 e Transmitir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
