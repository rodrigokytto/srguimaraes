import { CheckCircle2, Plus, Printer, QrCode, Search } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelPatrimonioAtivosErpKyttoProps {
  empresaAtivaId?: string;
  subAbaAtiva?: string;
  exibirToast?: (msg: string) => void;
}

export interface BemPatrimonial {
  id: string;
  codigoTombamento: string;
  descricao: string;
  categoria: "maquinas_equipamentos" | "veiculos" | "ferramentas" | "informatica" | "moveis_utensilios";
  categoriaNome: string;
  marca: string;
  modelo: string;
  numeroSerie: string;
  dataAquisicao: string;
  valorAquisicao: number;
  taxaDepreciacaoAnual: number; // ex: 10% ou 20%
  vidaUtilAnos: number;
  depreciacaoAcumulada: number;
  valorContabilResidual: number;
  setorLocalizacao: string;
  responsavelNome: string;
  estadoConservacao: "otimo" | "bom" | "regular" | "manutencao";
  empresaPertencente: string;
}

export interface RegistroManutencao {
  id: string;
  bemId: string;
  bemDescricao: string;
  data: string;
  tipo: "preventiva" | "corretiva";
  custo: number;
  prestador: string;
  detalhe: string;
  proximaDataRevisao: string;
}

const BENS_PADRAO: BemPatrimonial[] = [
  {
    id: "pat-01",
    codigoTombamento: "PAT-TGA-00102",
    descricao: "Veículo Fiorino Furgão 1.4 EVO Flex (Operacional Obra 01)",
    categoria: "veiculos",
    categoriaNome: "Veículos & Frotas",
    marca: "Fiat",
    modelo: "Fiorino Endurance",
    numeroSerie: "9BD1234567890",
    dataAquisicao: "15/02/2023",
    valorAquisicao: 92500.0,
    taxaDepreciacaoAnual: 20.0,
    vidaUtilAnos: 5,
    depreciacaoAcumulada: 33916.67,
    valorContabilResidual: 58583.33,
    setorLocalizacao: "Base Operacional Tangará da Serra",
    responsavelNome: "Valdir Pereira (Técnico Líder)",
    estadoConservacao: "otimo",
    empresaPertencente: "Gama Patrimonial",
  },
  {
    id: "pat-02",
    codigoTombamento: "PAT-TGA-00103",
    descricao: "Caminhonete Fiat Strada Endurance Cabine Dupla",
    categoria: "veiculos",
    categoriaNome: "Veículos & Frotas",
    marca: "Fiat",
    modelo: "Strada 1.3 Firefly",
    numeroSerie: "9BD9876543210",
    dataAquisicao: "10/06/2023",
    valorAquisicao: 104000.0,
    taxaDepreciacaoAnual: 20.0,
    vidaUtilAnos: 5,
    depreciacaoAcumulada: 31200.0,
    valorContabilResidual: 72800.0,
    setorLocalizacao: "Supervisão de Engenharia & Obras",
    responsavelNome: "Eng. Paulo Roberto Siqueira",
    estadoConservacao: "otimo",
    empresaPertencente: "Gama Soluções Financeiras & Consórcios",
  },
  {
    id: "pat-03",
    codigoTombamento: "PAT-TGA-00215",
    descricao: "Máquina de Pintura Mecanizada Airless Profissional",
    categoria: "maquinas_equipamentos",
    categoriaNome: "Máquinas & Equipamentos",
    marca: "Graco",
    modelo: "Ultra Max II 490 PC Pro",
    numeroSerie: "GRC-992144",
    dataAquisicao: "04/01/2024",
    valorAquisicao: 18450.0,
    taxaDepreciacaoAnual: 10.0,
    vidaUtilAnos: 10,
    depreciacaoAcumulada: 1691.25,
    valorContabilResidual: 16758.75,
    setorLocalizacao: "Galpão Central Almoxarifado",
    responsavelNome: "Marcos Rogério (Pintor Líder)",
    estadoConservacao: "otimo",
    empresaPertencente: "Gama Patrimonial",
  },
  {
    id: "pat-04",
    codigoTombamento: "PAT-TGA-00216",
    descricao: "Betoneira 400L com Motor Monofásico 2CV",
    categoria: "maquinas_equipamentos",
    categoriaNome: "Máquinas & Equipamentos",
    marca: "Menegotti",
    modelo: "Profissional 400 Litros",
    numeroSerie: "MNG-44129",
    dataAquisicao: "12/03/2023",
    valorAquisicao: 6850.0,
    taxaDepreciacaoAnual: 10.0,
    vidaUtilAnos: 10,
    depreciacaoAcumulada: 1141.67,
    valorContabilResidual: 5708.33,
    setorLocalizacao: "Canteiro de Obra Residencial Manacás",
    responsavelNome: "Mestre Carlos Santana",
    estadoConservacao: "bom",
    empresaPertencente: "Gama Soluções Financeiras & Consórcios",
  },
  {
    id: "pat-05",
    codigoTombamento: "PAT-TGA-00340",
    descricao: "Kit Martelo Demolidor Hexagonal 17kg com Ponteiro",
    categoria: "ferramentas",
    categoriaNome: "Ferramental & Utilidades",
    marca: "DeWalt",
    modelo: "D25901K 1500W",
    numeroSerie: "DW-882109",
    dataAquisicao: "20/07/2024",
    valorAquisicao: 5900.0,
    taxaDepreciacaoAnual: 20.0,
    vidaUtilAnos: 5,
    depreciacaoAcumulada: 393.33,
    valorContabilResidual: 5506.67,
    setorLocalizacao: "Almoxarifado Central TGA",
    responsavelNome: "Lucas Silveira",
    estadoConservacao: "otimo",
    empresaPertencente: "Gama Patrimonial",
  },
  {
    id: "pat-06",
    codigoTombamento: "PAT-TGA-00401",
    descricao: "Servidor Rack Dell PowerEdge R450 Xeon 64GB ECC (ERP Local)",
    categoria: "informatica",
    categoriaNome: "Tecnologia & Servidores",
    marca: "Dell",
    modelo: "PowerEdge R450",
    numeroSerie: "DELL-SRV-9941",
    dataAquisicao: "10/11/2024",
    valorAquisicao: 32000.0,
    taxaDepreciacaoAnual: 20.0,
    vidaUtilAnos: 5,
    depreciacaoAcumulada: 0.0,
    valorContabilResidual: 32000.0,
    setorLocalizacao: "Sala Segura / Datacenter TGA",
    responsavelNome: "Rodrigo Gonçalves",
    estadoConservacao: "otimo",
    empresaPertencente: "CasaNossa Imóveis",
  },
];

const MANUTENCOES_PADRAO: RegistroManutencao[] = [
  {
    id: "man-01",
    bemId: "pat-01",
    bemDescricao: "Fiorino Furgão 1.4 EVO Flex (Operacional 01)",
    data: "28/10/2026",
    tipo: "preventiva",
    custo: 850.0,
    prestador: "Auto Mecânica Tangará Centro",
    detalhe: "Troca de óleo sintético, filtros de ar/combustível e alinhamento/balanceamento 3D",
    proximaDataRevisao: "28/04/2027",
  },
  {
    id: "man-02",
    bemId: "pat-03",
    bemDescricao: "Máquina de Pintura Airless Graco",
    data: "05/11/2026",
    tipo: "preventiva",
    custo: 380.0,
    prestador: "Assistência Autorizada Graco MT",
    detalhe: "Revisão do pistão cerâmico, gaxetas de vedação e desobstrução de mangueira 15m",
    proximaDataRevisao: "05/05/2027",
  },
];

export default function PainelPatrimonioAtivosErpKytto({
  empresaAtivaId = "todas",
  subAbaAtiva,
  exibirToast,
}: PainelPatrimonioAtivosErpKyttoProps) {
  const [bens, setBens] = useState<BemPatrimonial[]>(BENS_PADRAO);
  const [manutencoes, _setManutencoes] = useState<RegistroManutencao[]>(MANUTENCOES_PADRAO);
  const [busca, setBusca] = useState("");
  const [categoriaFiltro, _setCategoriaFiltro] = useState<string>("todas");
  const [abaInterna, setAbaInterna] = useState<"ativos" | "manutencoes" | "depreciacao" | "etiquetas_qrcode">("ativos");

  useEffect(() => {
    if (subAbaAtiva === "depreciacao_linear" || subAbaAtiva === "depreciacao") {
      setAbaInterna("depreciacao");
    } else if (subAbaAtiva === "etiquetas_qrcode" || subAbaAtiva === "etiquetas") {
      setAbaInterna("etiquetas_qrcode");
    } else if (subAbaAtiva === "manutencoes_revisoes" || subAbaAtiva === "manutencoes") {
      setAbaInterna("manutencoes");
    } else if (subAbaAtiva === "bens_imobilizados" || subAbaAtiva === "ativos") {
      setAbaInterna("ativos");
    }
  }, [subAbaAtiva]);

  // Modal Novo Ativo
  const [modalNovoAtivo, setModalNovoAtivo] = useState(false);
  const [novoDescricao, setNovoDescricao] = useState("");
  const [novaMarca, setNovaMarca] = useState("");
  const [novoModelo, setNovoModelo] = useState("");
  const [novaCategoria, setNovaCategoria] = useState<BemPatrimonial["categoria"]>("maquinas_equipamentos");
  const [novoValor, setNovoValor] = useState("");
  const [novoSetor, setNovoSetor] = useState("Almoxarifado Central");
  const [novoResponsavel, setNovoResponsavel] = useState("");

  const bensFiltrados = useMemo(() => {
    return bens.filter((b) => {
      if (empresaAtivaId !== "todas" && !b.empresaPertencente.toLowerCase().includes(empresaAtivaId.toLowerCase())) {
        return false;
      }
      if (categoriaFiltro !== "todas" && b.categoria !== categoriaFiltro) return false;
      if (busca) {
        const termo = busca.toLowerCase();
        return (
          b.descricao.toLowerCase().includes(termo) ||
          b.codigoTombamento.toLowerCase().includes(termo) ||
          b.marca.toLowerCase().includes(termo) ||
          b.responsavelNome.toLowerCase().includes(termo)
        );
      }
      return true;
    });
  }, [bens, categoriaFiltro, busca, empresaAtivaId]);

  const totais = useMemo(() => {
    return bens.reduce(
      (acc, b) => ({
        aquisicao: acc.aquisicao + b.valorAquisicao,
        depreciacao: acc.depreciacao + b.depreciacaoAcumulada,
        residual: acc.residual + b.valorContabilResidual,
        qtdBens: acc.qtdBens + 1,
      }),
      { aquisicao: 0, depreciacao: 0, residual: 0, qtdBens: 0 },
    );
  }, [bens]);

  const handleSalvarNovoAtivo = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number.parseFloat(novoValor.replace(",", "."));
    if (Number.isNaN(val) || val <= 0) {
      exibirToast?.("Informe um valor de aquisição válido.");
      return;
    }
    const taxa =
      novaCategoria === "veiculos" || novaCategoria === "ferramentas" || novaCategoria === "informatica" ? 20.0 : 10.0;
    const novo: BemPatrimonial = {
      id: `pat-${Date.now()}`,
      codigoTombamento: `PAT-TGA-00${bens.length + 501}`,
      descricao: novoDescricao,
      categoria: novaCategoria,
      categoriaNome:
        novaCategoria === "veiculos"
          ? "Veículos & Frotas"
          : novaCategoria === "ferramentas"
            ? "Ferramental & Utilidades"
            : novaCategoria === "informatica"
              ? "Tecnologia & Servidores"
              : "Máquinas & Equipamentos",
      marca: novaMarca,
      modelo: novoModelo,
      numeroSerie: `SN-${Math.floor(100000 + Math.random() * 900000)}`,
      dataAquisicao: new Date().toLocaleDateString("pt-BR"),
      valorAquisicao: val,
      taxaDepreciacaoAnual: taxa,
      vidaUtilAnos: taxa === 20.0 ? 5 : 10,
      depreciacaoAcumulada: 0,
      valorContabilResidual: val,
      setorLocalizacao: novoSetor,
      responsavelNome: novoResponsavel || "Equipe Geral",
      estadoConservacao: "otimo",
      empresaPertencente: "Gama Patrimonial",
    };
    setBens([novo, ...bens]);
    setModalNovoAtivo(false);
    setNovoDescricao("");
    setNovoValor("");
    exibirToast?.(`Bem ${novo.codigoTombamento} tombado e integrado ao Ativo Imobilizado!`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPIS DE PATRIMÔNIO E ATIVOS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>BENS ATIVOS TOMBADOS</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a" }}>{totais.qtdBens} Itens</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>100% Plaqueados c/ QR Code</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
            VALOR HISTÓRICO DE AQUISIÇÃO
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7" }}>{reais(totais.aquisicao)}</div>
          <span style={{ fontSize: 12, color: "#475569" }}>Custo de aquisição em NFs</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>DEPRECIAÇÃO ACUMULADA</div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#dc2626" }}>- {reais(totais.depreciacao)}</div>
          <span style={{ fontSize: 12, color: "#dc2626" }}>Linear mensal (IN RFB 1700)</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
            VALOR RESIDUAL CONTÁBIL
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a" }}>{reais(totais.residual)}</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Patrimônio Líquido Real</span>
        </div>
      </div>

      {/* BARRA DE NAVEGAÇÃO E AÇÕES */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            onClick={() => setAbaInterna("ativos")}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: abaInterna === "ativos" ? "#0f172a" : "#f1f5f9",
              color: abaInterna === "ativos" ? "#ffffff" : "#475569",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Bens Imobilizados ({bens.length})
          </button>
          <button
            type="button"
            onClick={() => setAbaInterna("manutencoes")}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: abaInterna === "manutencoes" ? "#0f172a" : "#f1f5f9",
              color: abaInterna === "manutencoes" ? "#ffffff" : "#475569",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Manutenções & Revisões ({manutencoes.length})
          </button>
          <button
            type="button"
            onClick={() => setAbaInterna("depreciacao")}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: abaInterna === "depreciacao" ? "#0f172a" : "#f1f5f9",
              color: abaInterna === "depreciacao" ? "#ffffff" : "#475569",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            📉 Depreciação Contábil Linear
          </button>
          <button
            type="button"
            onClick={() => setAbaInterna("etiquetas_qrcode")}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: abaInterna === "etiquetas_qrcode" ? "#0f172a" : "#f1f5f9",
              color: abaInterna === "etiquetas_qrcode" ? "#ffffff" : "#475569",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            🏷️ Plaquetas & QR Code ({bens.length})
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ position: "relative" }}>
            <Search size={16} color="#94a3b8" style={{ position: "absolute", left: 10, top: 10 }} />
            <input
              type="text"
              placeholder="Buscar tombamento, modelo, setor..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                padding: "8px 12px 8px 32px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                width: 260,
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => setModalNovoAtivo(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: "#0284c7",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Plus size={16} /> Novo Bem Patrimonial
          </button>
        </div>
      </div>

      {/* ABA: BENS PATRIMONIAIS */}
      {abaInterna === "ativos" && (
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>TOMBAMENTO / BEM</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>CATEGORIA</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>AQUISIÇÃO & TAXA</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>DEPRECIAÇÃO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>VALOR RESIDUAL</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>SETOR & RESPONSÁVEL</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>ESTADO</th>
              </tr>
            </thead>
            <tbody>
              {bensFiltrados.map((b) => (
                <tr key={b.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          background: "#0f172a",
                          color: "#ffffff",
                          fontFamily: "monospace",
                          fontSize: 11,
                          padding: "2px 6px",
                          borderRadius: 4,
                          fontWeight: 700,
                        }}
                      >
                        {b.codigoTombamento}
                      </span>
                    </div>
                    <div style={{ fontWeight: 800, color: "#0f172a", marginTop: 4 }}>{b.descricao}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>
                      {b.marca} {b.modelo} · S/N: {b.numeroSerie}
                    </div>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 600,
                        background: "#f1f5f9",
                        color: "#334155",
                      }}
                    >
                      {b.categoriaNome}
                    </span>
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ fontWeight: 700, color: "#1e293b" }}>{reais(b.valorAquisicao)}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>
                      {b.dataAquisicao} ({b.taxaDepreciacaoAnual}% a.a.)
                    </div>
                  </td>
                  <td style={{ padding: "14px 16px", color: "#dc2626", fontWeight: 600 }}>
                    - {reais(b.depreciacaoAcumulada)}
                  </td>
                  <td style={{ padding: "14px 16px", fontWeight: 800, color: "#16a34a" }}>
                    {reais(b.valorContabilResidual)}
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ fontWeight: 600, color: "#1e293b" }}>{b.setorLocalizacao}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>{b.responsavelNome}</div>
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "center" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: 12,
                        fontSize: 11,
                        fontWeight: 800,
                        background: b.estadoConservacao === "otimo" ? "#dcfce7" : "#fef3c7",
                        color: b.estadoConservacao === "otimo" ? "#166534" : "#92400e",
                      }}
                    >
                      {b.estadoConservacao.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ABA: HISTÓRICO DE MANUTENÇÕES */}
      {abaInterna === "manutencoes" && (
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>DATA</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>BEM / EQUIPAMENTO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>TIPO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>PRESTADOR / OFICINA</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>SERVIÇOS EXECUTADOS</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>CUSTO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>PRÓXIMA REVISÃO</th>
              </tr>
            </thead>
            <tbody>
              {manutencoes.map((m) => (
                <tr key={m.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 16px", color: "#64748b" }}>{m.data}</td>
                  <td style={{ padding: "12px 16px", fontWeight: 700, color: "#1e293b" }}>{m.bemDescricao}</td>
                  <td style={{ padding: "12px 16px" }}>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                        background: m.tipo === "preventiva" ? "#e0f2fe" : "#fee2e2",
                        color: m.tipo === "preventiva" ? "#0369a1" : "#b91c1c",
                      }}
                    >
                      {m.tipo.toUpperCase()}
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px", color: "#334155" }}>{m.prestador}</td>
                  <td style={{ padding: "12px 16px", color: "#475569" }}>{m.detalhe}</td>
                  <td style={{ padding: "12px 16px", fontWeight: 800, color: "#0f172a" }}>{reais(m.custo)}</td>
                  <td style={{ padding: "12px 16px", color: "#16a34a", fontWeight: 700 }}>{m.proximaDataRevisao}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ABA: DEPRECIAÇÃO CONTÁBIL LINEAR */}
      {abaInterna === "depreciacao" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              background: "#ffffff",
              padding: "20px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div>
              <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                Mapa de Depreciação Linear Contábil do Ativo Imobilizado
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                Apuração mensal de quotas com taxas oficiais da Receita Federal (IN RFB nº 1.700/2017) e geração direta
                de lançamentos contábeis.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  const totalMensal = bens.reduce(
                    (acc, b) => acc + (b.valorAquisicao * (b.taxaDepreciacaoAnual / 100)) / 12,
                    0,
                  );
                  exibirToast?.(
                    "Cota mensal de " +
                      reais(totalMensal) +
                      " contabilizada no Razão! D: Despesas de Depreciação / C: Deprec. Acumulada",
                  );
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 18px",
                  borderRadius: 8,
                  border: "none",
                  background: "#059669",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                <CheckCircle2 size={16} /> Contabilizar Cota Mensal no Razão
              </button>
            </div>
          </div>

          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>TOMBAMENTO / BEM</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>VALOR AQUISIÇÃO</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>TAXA ANUAL</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>COTA MENSAL</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>DEPREC. ACUMULADA</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>VALOR RESIDUAL</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>STATUS CONTÁBIL</th>
                </tr>
              </thead>
              <tbody>
                {bensFiltrados.map((b) => {
                  const cotaMensal = (b.valorAquisicao * (b.taxaDepreciacaoAnual / 100)) / 12;
                  return (
                    <tr key={b.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ fontWeight: 800, color: "#0f172a" }}>{b.descricao}</div>
                        <div style={{ fontSize: 11, fontFamily: "monospace", color: "#6366f1" }}>
                          {b.codigoTombamento}
                        </div>
                      </td>
                      <td style={{ padding: "14px 16px", fontWeight: 700, color: "#1e293b" }}>
                        {reais(b.valorAquisicao)}
                      </td>
                      <td style={{ padding: "14px 16px", color: "#475569" }}>
                        {b.taxaDepreciacaoAnual}% a.a. ({b.vidaUtilAnos} anos)
                      </td>
                      <td style={{ padding: "14px 16px", fontWeight: 800, color: "#dc2626" }}>
                        - {reais(cotaMensal)}/mês
                      </td>
                      <td style={{ padding: "14px 16px", color: "#dc2626" }}>- {reais(b.depreciacaoAcumulada)}</td>
                      <td style={{ padding: "14px 16px", fontWeight: 800, color: "#16a34a" }}>
                        {reais(b.valorContabilResidual)}
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "center" }}>
                        <span
                          style={{
                            padding: "3px 8px",
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 700,
                            background: "#dbeafe",
                            color: "#1e40af",
                          }}
                        >
                          EM DEPRECIAÇÃO
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA: PLAQUETAS & QR CODE */}
      {abaInterna === "etiquetas_qrcode" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              background: "#ffffff",
              padding: "20px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div>
              <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                Emissão de Plaquetas Patrimoniais com QR Code
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                Plaquetas institucionais em vinil de alta resistência para controle de ferramentas, veículos e
                maquinários da empresa.
              </p>
            </div>
            <button
              type="button"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                background: "#0284c7",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              <Printer size={16} /> Imprimir Todas as Plaquetas (PDF A4)
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
            {bensFiltrados.map((b) => (
              <div
                key={b.id}
                style={{
                  background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
                  borderRadius: 12,
                  padding: 16,
                  color: "#ffffff",
                  boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
                  border: "1px solid #334155",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div
                      style={{
                        fontSize: 10,
                        letterSpacing: 1.5,
                        textTransform: "uppercase",
                        color: "#94a3b8",
                        fontWeight: 800,
                      }}
                    >
                      GRUPO CASA NOVA · PATRIMÔNIO
                    </div>
                    <div
                      style={{ fontSize: 16, fontWeight: 900, color: "#38bdf8", fontFamily: "monospace", marginTop: 4 }}
                    >
                      {b.codigoTombamento}
                    </div>
                  </div>
                  <div style={{ background: "#ffffff", padding: 4, borderRadius: 6 }}>
                    <QrCode size={40} color="#0f172a" />
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#ffffff", marginBottom: 4 }}>{b.descricao}</div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>
                    {b.marca} {b.modelo} · S/N: {b.numeroSerie}
                  </div>
                  <div style={{ fontSize: 11, color: "#38bdf8", marginTop: 4 }}>
                    Setor: {b.setorLocalizacao} · Resp: {b.responsavelNome}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderTop: "1px solid #334155",
                    paddingTop: 10,
                  }}
                >
                  <span style={{ fontSize: 10, color: "#64748b" }}>Tombado em {b.dataAquisicao}</span>
                  <button
                    type="button"
                    style={{
                      background: "rgba(255,255,255,0.1)",
                      border: "1px solid rgba(255,255,255,0.2)",
                      color: "#ffffff",
                      padding: "4px 10px",
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Printer size={12} /> Imprimir
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL NOVO BEM PATRIMONIAL */}
      {modalNovoAtivo && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 520,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
              Tombamento de Novo Bem Patrimonial
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              Registro no Ativo Imobilizado com cálculo automático de depreciação contábil.
            </p>

            <form onSubmit={handleSalvarNovoAtivo} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Descrição Completa do Bem
                </label>
                <input
                  type="text"
                  placeholder="Ex: Furadeira de Impacto Profissional c/ Maleta"
                  value={novoDescricao}
                  onChange={(e) => setNovoDescricao(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Categoria Contábil
                  </label>
                  <select
                    value={novaCategoria}
                    onChange={(e) => setNovaCategoria(e.target.value as BemPatrimonial["categoria"])}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                      background: "#ffffff",
                    }}
                  >
                    <option value="maquinas_equipamentos">Máquinas & Equipamentos (10% a.a.)</option>
                    <option value="veiculos">Veículos & Frotas (20% a.a.)</option>
                    <option value="ferramentas">Ferramental & Utilidades (20% a.a.)</option>
                    <option value="informatica">Tecnologia & Servidores (20% a.a.)</option>
                    <option value="moveis_utensilios">Móveis & Utensílios (10% a.a.)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Valor de Aquisição (R$)
                  </label>
                  <input
                    type="text"
                    placeholder="0,00"
                    value={novoValor}
                    onChange={(e) => setNovoValor(e.target.value)}
                    required
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Marca
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: DeWalt / Bosch"
                    value={novaMarca}
                    onChange={(e) => setNovaMarca(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Modelo
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: DCD7781"
                    value={novoModelo}
                    onChange={(e) => setNovoModelo(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Setor / Localização
                  </label>
                  <input
                    type="text"
                    value={novoSetor}
                    onChange={(e) => setNovoSetor(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Responsável / Custodiante
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Lucas Silveira"
                    value={novoResponsavel}
                    onChange={(e) => setNovoResponsavel(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovoAtivo(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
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
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Gravar e Gerar Plaqueta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
