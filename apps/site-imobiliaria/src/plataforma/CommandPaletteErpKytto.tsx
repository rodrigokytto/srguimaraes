import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  Camera,
  CreditCard,
  DollarSign,
  FileCheck,
  FileText,
  HardHat,
  type LucideIcon,
  Network,
  Package,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import type { AreaErp } from "./ErpKyttoMultiModulo";

interface CommandPaletteProps {
  aberto: boolean;
  aoFechar: () => void;
  aoSelecionar: (area: AreaErp, tab?: string) => void;
}

interface ItemComando {
  id: string;
  titulo: string;
  descricao: string;
  categoria: string;
  area: AreaErp;
  tab?: string;
  icone: LucideIcon;
}

export const CommandPaletteErpKytto: React.FC<CommandPaletteProps> = ({ aberto, aoFechar, aoSelecionar }) => {
  const [busca, setBusca] = useState("");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        if (aberto) aoFechar();
      }
      if (e.key === "Escape" && aberto) {
        aoFechar();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [aberto, aoFechar]);

  const comandos: ItemComando[] = [
    {
      id: "cmd-dre-avancada",
      titulo: "DRE Gerencial Avançada, EBITDA & Ponto de Equilíbrio",
      descricao: "Demonstrativo contábil CPC / Lei 6.404/76, margens e break-even",
      categoria: "Finanças & Contabilidade",
      area: "gestao",
      tab: "dre_gerencial_avancada",
      icone: BarChart3,
    },
    {
      id: "cmd-contratos-medicoes",
      titulo: "Contratos de Empreitada, Medições de Canteiro & Caução (5%)",
      descricao: "Avanço físico de obras, INCC-DI FGV e eventos para Ultra e Gestão de Pessoas & RH",
      categoria: "Engenharia & Canteiro",
      area: "gestao",
      tab: "contratos_medicoes_obras",
      icone: HardHat,
    },
    {
      id: "cmd-balanca-romaneios",
      titulo: "Balança Rodoviária, Tickets de Carga & Nível de Silos CCO",
      descricao: "Pesagem bruta/tara/líquida de caminhões e capacidade dos silos de agregados",
      categoria: "Suprimentos & Usina CCO",
      area: "compras_estoque",
      tab: "balanca_romaneios",
      icone: Scale,
    },
    {
      id: "cmd-torre-antifraude",
      titulo: "Torre de Controle Antifraude & Telemetria Toledo DLC-10t",
      descricao: "Telemetria das 8 células de carga, tara dinâmica e câmeras LPR/OCR",
      categoria: "Segurança & CCO",
      area: "compras_estoque",
      tab: "torre_antifraude",
      icone: ShieldCheck,
    },
    {
      id: "cmd-laboratorio-concreto",
      titulo: "Laboratório Tecnológico do Concreto NBR 5739 & Rompimento CPs",
      descricao: "Moldagem de CPs 10x20cm, ensaio de prensa hidráulica 3/7/14/28d e laudo técnico",
      categoria: "Laboratório & Usina CCO",
      area: "compras_estoque",
      tab: "laboratorio_concreto",
      icone: Activity,
    },
    {
      id: "cmd-cameras-vision-lpr",
      titulo: "Torre de Câmeras CCO & Visão Computacional OCR LPR Mercosul",
      descricao: "Reconhecimento automático de placas, controle de cancelas e armazenamento seguro SHA-256",
      categoria: "Segurança & CCO",
      area: "compras_estoque",
      tab: "cameras_vision_lpr",
      icone: Camera,
    },
    {
      id: "cmd-oficina-manutencao",
      titulo: "Ordem de Serviço (OS) & Manutenção Preventiva de Frotas/Betoneiras",
      descricao: "Horímetro de redutor, Km do chassi, óleo ISO VG 220 e apontamento de peças",
      categoria: "Frotas & Oficina",
      area: "compras_estoque",
      tab: "oficina_frotas",
      icone: Wrench,
    },
    {
      id: "cmd-barramento-eventos",
      titulo: "Console do Barramento de Eventos Internos (Gestão de Pessoas & RH ⇄ Ultra)",
      descricao: "Inspeção de payload JSON, latência em tempo real, integridade HMAC-SHA256 e reenvio",
      categoria: "Integrações & Barramento",
      area: "gestao",
      tab: "barramento_eventos",
      icone: Zap,
    },
    {
      id: "cmd-usina-concreto",
      titulo: "Central de Dosagem CCO & Usina de Concreto Traços Fck",
      descricao: "Traços Fck 20-35 MPa NBR 7212, Slump Test NBR NM 67 e romaneios",
      categoria: "Engenharia & Usina CCO",
      area: "compras_estoque",
      tab: "usina_concreto",
      icone: Building2,
    },
    {
      id: "cmd-pdv-balcao",
      titulo: "Frente de Caixa PDV Balcão Offline & NFC-e SEFAZ-MT",
      descricao: "Operação balcão offline, leitor de código de barras e contingência",
      categoria: "Vendas & PDV",
      area: "loja_online",
      tab: "pdv_balcao_offline",
      icone: CreditCard,
    },
    {
      id: "cmd-pacote-contador",
      titulo: "Pacote do Contador (ZIP Mensal) & Barramento de Eventos",
      descricao: "Download ZIP mensal (SPED EFD, XMLs, CSV, Guias Pix) e auditoria SHA-256",
      categoria: "Fiscal & Contabilidade",
      area: "fiscal",
      tab: "pacote_contador_zip",
      icone: FileCheck,
    },
    {
      id: "cmd-sincronizacao-eventos",
      titulo: "Barramento de Sincronização por Eventos (Gestão de Pessoas & RH ⇄ Ultra)",
      descricao: "Entrega garantida de eventos internos com hash SHA-256 e retentativas",
      categoria: "Arquitetura & Barramento",
      area: "gestao",
      tab: "sincronizacao_eventos",
      icone: Network,
    },
    {
      id: "cmd-ia-advisor",
      titulo: "IA Advisor & Forecast Financeiro Preditivo 90 Dias",
      descricao: "Projeção estocástica de caixa, estresse e índice de liquidez seca",
      categoria: "Inteligência Artificial",
      area: "gestao",
      tab: "ia_advisor_forecast",
      icone: Sparkles,
    },
    {
      id: "cmd-rh-folha",
      titulo: "Recursos Humanos, Folha de Pagamento & eSocial S-1200",
      descricao: "Proventos, periculosidade NR-10, FGTS Digital Pix e holerites",
      categoria: "Recursos Humanos",
      area: "gestao",
      tab: "rh_folha_esocial",
      icone: Users,
    },
    {
      id: "cmd-retencoes-reinf",
      titulo: "Retenções Tributárias Fonte (INSS, ISSQN CNO) & Reinf",
      descricao: "Apuração de retenções de serviços tomados e DCTFWeb com Pix Bacen",
      categoria: "Fiscal & Tributário",
      area: "gestao",
      tab: "retencoes_reinf",
      icone: FileText,
    },
    {
      id: "cmd-sped-fiscal",
      titulo: "SPED Fiscal EFD ICMS/IPI & Pré-PVA SEFAZ-MT",
      descricao: "Geração dos Blocos 0 a 9 (Leiaute 020), DAR-19 MT e validação fiscal",
      categoria: "Fiscal & Tributário",
      area: "fiscal",
      tab: "sped_fiscal",
      icone: FileText,
    },
    {
      id: "cmd-conferencia-3way",
      titulo: "Conferência Cega 3-Way Matching (PO x NF-e x Físico)",
      descricao: "Recebimento cego de cargas, tolerância de pesagem e liberação de fatura",
      categoria: "Supply Chain",
      area: "compras_estoque",
      tab: "conferencia_3way",
      icone: Package,
    },
    {
      id: "cmd-frotas-oficina",
      titulo: "Frotas Operacionais, Checklist Diário & Abastecimento Km/L",
      descricao: "Manutenção preventiva, caminhões basculantes e controle de consumo",
      categoria: "Frotas & Logística",
      area: "fechamento_diario",
      tab: "frotas_checklist",
      icone: Truck,
    },
    {
      id: "cmd-boletos-cnab",
      titulo: "Boletos Híbridos Pix Bacen & CNAB 240/400",
      descricao: "Emissão de boletos com QR Code Pix dinâmico, remessa e conciliação",
      categoria: "Finanças & Cobrança",
      area: "gestao",
      tab: "boletos_cnab",
      icone: DollarSign,
    },
  ];

  const filtrados = comandos.filter(
    (c) =>
      c.titulo.toLowerCase().includes(busca.toLowerCase()) ||
      c.descricao.toLowerCase().includes(busca.toLowerCase()) ||
      c.categoria.toLowerCase().includes(busca.toLowerCase()),
  );

  if (!aberto) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        zIndex: 99999,
        paddingTop: "10vh",
        paddingLeft: 20,
        paddingRight: 20,
      }}
    >
      <button
        type="button"
        aria-label="Fechar paleta"
        onClick={aoFechar}
        style={{
          position: "absolute",
          inset: 0,
          background: "transparent",
          border: "none",
          cursor: "default",
          zIndex: 1,
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Paleta de Comandos ERP"
        style={{
          position: "relative",
          zIndex: 2,
          background: "#ffffff",
          borderRadius: 14,
          maxWidth: 680,
          width: "100%",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          overflow: "hidden",
          border: "1px solid #cbd5e1",
        }}
      >
        {/* INPUT DE BUSCA */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            gap: 12,
          }}
        >
          <Search size={22} color="#0284c7" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Digite para buscar módulos, funções ou atalhos (ex: DRE, Balança, Usina, SPED, Eventos)..."
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              fontSize: 16,
              fontWeight: 600,
              color: "#0f172a",
            }}
          />
          <kbd
            style={{
              fontSize: 11,
              fontWeight: 700,
              background: "#f1f5f9",
              color: "#64748b",
              padding: "4px 8px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
            }}
          >
            ESC
          </kbd>
        </div>

        {/* LISTAGEM DE COMANDOS */}
        <div style={{ maxHeight: "55vh", overflowY: "auto", padding: "8px 12px" }}>
          {filtrados.length === 0 ? (
            <div style={{ padding: "32px 20px", textAlign: "center", color: "#64748b", fontSize: 14 }}>
              Nenhum módulo encontrado para "{busca}".
            </div>
          ) : (
            filtrados.map((c) => {
              const Icone = c.icone;
              return (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => {
                    aoSelecionar(c.area, c.tab);
                    aoFechar();
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    width: "100%",
                    padding: "12px 14px",
                    borderRadius: 8,
                    border: "none",
                    background: "transparent",
                    textAlign: "left",
                    cursor: "pointer",
                    transition: "background 0.15s",
                    gap: 14,
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <div
                    style={{
                      background: "#e0f2fe",
                      padding: 10,
                      borderRadius: 8,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icone size={20} color="#0284c7" />
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: "#0f172a" }}>{c.titulo}</span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          background: "#f1f5f9",
                          color: "#64748b",
                          padding: "2px 6px",
                          borderRadius: 4,
                        }}
                      >
                        {c.categoria}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{c.descricao}</div>
                  </div>

                  <ArrowRight size={16} color="#94a3b8" />
                </button>
              );
            })
          )}
        </div>

        {/* FOOTER DA PALETA */}
        <div
          style={{
            padding: "10px 18px",
            background: "#f8fafc",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            fontSize: 11,
            color: "#64748b",
          }}
        >
          <span>Navegue com o mouse ou utilize o teclado</span>
          <span>
            Atalho Global: <strong>Ctrl + K</strong>
          </span>
        </div>
      </div>
    </div>
  );
};

export default CommandPaletteErpKytto;
