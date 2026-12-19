import {
  ArrowRight,
  Building2,
  Calculator,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  CreditCard,
  Database,
  KeyRound,
  PieChart,
  Plus,
  Printer,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
} from "lucide-react";
import type React from "react";
import { Link, useLocation } from "react-router-dom";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";

export const MODULOS_ESTRATEGICOS_GUIMARAES = [
  {
    slug: "/plataforma/construtora/predios-engenharia",
    curto: "Engenharia Predial & Torres Verticais",
    area: "Construção Vertical",
    descricao:
      "Orçamentador NBR 12721 / CUB-MT, Linha de Balanço de lajes, tráfego de elevadores NBR NM 207 e dossiê timbrado da torre.",
    cor: "#0f172a",
    bg: "#f8fafc",
    borda: "#cbd5e1",
    icone: Building2,
  },
  {
    slug: "/plataforma/construtora/ia-hub",
    curto: "Hub de IA & Copiloto Engenharia",
    area: "Inteligência Artificial",
    descricao:
      "Copiloto ao vivo KyttoIA com raciocínio matemático, cálculo estrutural e auditoria tributária SEFAZ-MT.",
    cor: "#E0531A",
    bg: "#fff7ed",
    borda: "#fed7aa",
    icone: Sparkles,
  },
  {
    slug: "/plataforma/propostas-orcamentos-erp",
    curto: "Orçamentos, CPUs & Curva S",
    area: "Engenharia & Custos",
    descricao:
      "Elaboração de orçamentos com 24 CPUs analíticas, 7.675 insumos SINAPI-MT, BDI canônico e Curva S dinâmica.",
    cor: "#E0531A",
    bg: "#fff7ed",
    borda: "#fed7aa",
    icone: Calculator,
  },
  {
    slug: "/plataforma/construtora/cadastro-materiais",
    curto: "Cadastro de Materiais (IA & Lote)",
    area: "Suprimentos & Cadastro",
    descricao:
      "Cadastro assistido por IA, importação em lote CSV/Excel, 7.675 insumos SINAPI-MT e enquadramento fiscal SEFAZ-MT completo.",
    cor: "#ea580c",
    bg: "#fff7ed",
    borda: "#fed7aa",
    icone: Plus,
  },
  {
    slug: "/plataforma/obras-cronograma-sinapi",
    curto: "Cronograma de Obras & EVM",
    area: "Gestão de Obras",
    descricao:
      "Curva S e Análise de Valor Agregado (BAC, VP, VA, CR, IDP, IDC, EAC) e Portal do Cliente em tempo real.",
    cor: "#1e3a8a",
    bg: "#eff6ff",
    borda: "#bfdbfe",
    icone: Building2,
  },
  {
    slug: "/plataforma/construtora/rdo",
    curto: "Diário de Obras Digital (RDO)",
    area: "Canteiro & Campo",
    descricao: "RDO diário com clima MT, efetivo, fotos georreferenciadas, ocorrências e assinatura digital do RT.",
    cor: "#0284c7",
    bg: "#f0f9ff",
    borda: "#bae6fd",
    icone: ClipboardCheck,
  },
  {
    slug: "/plataforma/construtora/calculadora-bdi-tcu",
    curto: "Calculadora BDI & Desoneração TCU",
    area: "Engenharia Econômica",
    descricao: "Cálculo canônico Acórdão 2622/2013-TCU com CPRB desonerada 4,5% vs. 20% patronal e ISSQN.",
    cor: "#059669",
    bg: "#ecfdf5",
    borda: "#a7f3d0",
    icone: PieChart,
  },
  {
    slug: "/plataforma/viabilidade-curva-abc",
    curto: "Viabilidade & Curva ABC",
    area: "Engenharia Econômica",
    descricao: "Curva ABC de insumos da obra (80-15-5), fluxo de caixa descontado e TIR do empreendimento.",
    cor: "#0891b2",
    bg: "#ecfeff",
    borda: "#a5f3fc",
    icone: Search,
  },
  {
    slug: "/plataforma/construtora/suprimentos",
    curto: "Suprimentos & Ordens de Compra",
    area: "Compras & Insumos",
    descricao: "Catálogo Brasil com 18.780 itens, 288 marcas e cotação multi-locais em redes de MT.",
    cor: "#d97706",
    bg: "#fffbeb",
    borda: "#fde68a",
    icone: Database,
  },
  {
    slug: "/plataforma/laboratorio-concreto",
    curto: "Laboratório & Usina Concreto",
    area: "Controle Tecnológico",
    descricao: "Rastreabilidade de corpos de prova (7, 14, 28 dias), traços fck 20 a 40 MPa e slump test.",
    cor: "#4f46e5",
    bg: "#eef2ff",
    borda: "#c7d2fe",
    icone: ShieldCheck,
  },
  {
    slug: "/plataforma/sketchup-video-obras",
    curto: "Vídeo 3D & Animações",
    area: "Visualização & Marketing",
    descricao: "Geração de renders cinematográficos e vídeos do canteiro para investidores e clientes.",
    cor: "#ea580c",
    bg: "#fff7ed",
    borda: "#ffedd5",
    icone: Video,
  },
  {
    slug: "/plataforma/construtora/sincronizacao-ultra",
    curto: "Canteiro Offline & Sync",
    area: "Infraestrutura de Obra",
    descricao: "Sincronização bidirecional de dados da obra mesmo sem internet no canteiro.",
    cor: "#2563eb",
    bg: "#eff6ff",
    borda: "#bfdbfe",
    icone: Radio,
  },
  {
    slug: "/plataforma/mcp-dados-ia",
    curto: "Servidor MCP & Pergunte aos Dados",
    area: "Dados & IA",
    descricao: "Exposição de ferramentas MCP (Model Context Protocol) e consultas inteligentes em linguagem natural.",
    cor: "#7c3aed",
    bg: "#f5f3ff",
    borda: "#ddd6fe",
    icone: Database,
  },
];

export const MODULOS_ESTRATEGICOS_360 = [
  {
    slug: "/plataforma/consorcios",
    curto: "Consórcios & Cartas Contempladas",
    area: "Crédito & Vendas",
    descricao:
      "Simulações com parcelas reduzidas, 10 administradoras homologadas (Caixa, BB, Porto, Rodobens) e gestão de leads.",
    cor: "#059669",
    bg: "#ecfdf5",
    borda: "#a7f3d0",
    icone: Calculator,
  },
  {
    slug: "/plataforma/vistorias",
    curto: "Vistorias de Obra & Laudo A4",
    area: "Obras & Campo",
    descricao: "Vistoria cômodo a cômodo, leitura Energisa/SAMAE, fotos com GPS, contestação 48h e assinatura PAdES.",
    cor: "#0284c7",
    bg: "#f0f9ff",
    borda: "#FED7AA",
    icone: ClipboardCheck,
  },
  {
    slug: "/plataforma/roteiro-visitas",
    curto: "Roteiro de Visitas Otimizado",
    area: "Atendimento & CRM",
    descricao: "Sequenciamento GPS 2-Opt em Tangará da Serra, reserva de chaves, Waze/Maps e opinião 360 do cliente.",
    cor: "#16a34a",
    bg: "#f0fdf4",
    borda: "#bbf7d0",
    icone: Compass,
  },
  {
    slug: "/plataforma/roleta-leads",
    curto: "Roleta de Leads (SLA 15min)",
    area: "Atendimento & CRM",
    descricao: "Distribuição automática por plantão e especialidade com transbordo em tempo real no servidor.",
    cor: "#ca8a04",
    bg: "#fefce8",
    borda: "#fef08a",
    icone: Users,
  },
  {
    slug: "/plataforma/cadastro-imovel-ia",
    curto: "Cadastro Imóvel Áudio/Matrícula",
    area: "Acervo & Anúncios",
    descricao: "Extração estruturada a partir de áudio do corretor ou certidão do 1º Ofício de Registro de Imóveis.",
    cor: "#6d28d9",
    bg: "#f5f3ff",
    borda: "#ddd6fe",
    icone: Sparkles,
  },
  {
    slug: "/plataforma/rateio-comissoes",
    curto: "Rateio de Comissões & RPA",
    area: "Contratos & Fiscal",
    descricao: "Divisão automática Captador × Vendedor × Gerência × Imobiliária com cálculo de retenções e recibo.",
    cor: "#be123c",
    bg: "#fff1f2",
    borda: "#fecdd3",
    icone: PieChart,
  },
  {
    slug: "/plataforma/ia-governanca-lgpd",
    curto: "Governança IA, Conhecimento & LGPD",
    area: "Plataforma & IA",
    descricao:
      "Modelos abertos no GCP com custo zero por token, base de conhecimento aprovada e pedidos do titular LGPD.",
    cor: "#4f46e5",
    bg: "#eef2ff",
    borda: "#c7d2fe",
    icone: ShieldCheck,
  },
  {
    slug: "/plataforma/busca-embeddings",
    curto: "Busca Semântica por Embeddings",
    area: "Site & Portais",
    descricao: "Recuperação neural vetorial de imóveis quando os filtros tradicionais encontram poucos resultados.",
    cor: "#0891b2",
    bg: "#ecfeff",
    borda: "#a5f3fc",
    icone: Search,
  },
  {
    slug: "/plataforma/sketchup-video-obras",
    curto: "Vídeo de Obras do SketchUp 3D",
    area: "Construtora",
    descricao: "Renderização automatizada de vídeos e animações de lançamentos imobiliários a partir de modelos 3D.",
    cor: "#d97706",
    bg: "#fffbeb",
    borda: "#fde68a",
    icone: Video,
  },
  {
    slug: "/plataforma/cofre-a1-auditoria",
    curto: "Cofre Certificado A1 & Auditoria ERP",
    area: "ERP Fiscal & Gestão",
    descricao: "Armazenamento seguro de certificados digitais A1, teste de SEFAZ-MT e trilha de auditoria contábil.",
    cor: "#059669",
    bg: "#ecfdf5",
    borda: "#a7f3d0",
    icone: KeyRound,
  },
  {
    slug: "/plataforma/fotografo-ia-acervo",
    curto: "Fotógrafo IA & Acervo HDR",
    area: "Acervo & Fotos",
    descricao: "Auditoria estética, correção HDR de iluminação, céu azul e virtual staging automático com IA.",
    cor: "#ea580c",
    bg: "#fff7ed",
    borda: "#ffedd5",
    icone: Camera,
  },
  {
    slug: "/plataforma/portais-push-corretor",
    curto: "Portais & Push do Corretor",
    area: "Marketing & CRM",
    descricao: "Sincronização com ZAP, VivaReal, OLX e Imovelweb com entrada automática no funil e push Web VAPID.",
    cor: "#2563eb",
    bg: "#eff6ff",
    borda: "#bfdbfe",
    icone: Radio,
  },
  {
    slug: "/plataforma/open-finance-conciliacao",
    curto: "Open Finance & Conciliação Corban",
    area: "Crédito & Finanças",
    descricao: "Conciliação multi-banco com extrato OFX e pré-aprovação de crédito Caixa via Open Finance e SERPRO.",
    cor: "#0d9488",
    bg: "#FFF7ED",
    borda: "#99f6e4",
    icone: CreditCard,
  },
  {
    slug: "/plataforma/parcerias",
    curto: "Rede de Parcerias & Co-corretagem",
    area: "Mercado & Vendas",
    descricao:
      "Rede colaborativa de corretores com divisão de comissão homologada e compartilhamento seguro de acervo.",
    cor: "#059669",
    bg: "#ecfdf5",
    borda: "#a7f3d0",
    icone: Users,
  },
  {
    slug: "/plataforma/mcp-dados-ia",
    curto: "Servidor MCP & Pergunte aos Dados",
    area: "Dados & IA",
    descricao: "Exposição de ferramentas MCP (Model Context Protocol) e consultas inteligentes em linguagem natural.",
    cor: "#7c3aed",
    bg: "#f5f3ff",
    borda: "#ddd6fe",
    icone: Database,
  },
];

export const BarraNavegacaoRapidaModulos360: React.FC<{ tituloModulo?: string }> = ({ tituloModulo }) => {
  const local = useLocation();
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  const ehGuimaraes = ehGuimaraesConstrutora(site);
  const modulosVisiveis = ehGuimaraes
    ? MODULOS_ESTRATEGICOS_GUIMARAES
    : MODULOS_ESTRATEGICOS_360.filter((m) => ehGama || m.slug !== "/plataforma/consorcios");

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        padding: "12px 16px",
        marginBottom: "18px",
        boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "10px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              background: "#dcfce7",
              color: "#166534",
              fontSize: "11px",
              fontWeight: 800,
              padding: "3px 8px",
              borderRadius: "999px",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <CheckCircle2 size={12} /> {ehGuimaraes ? "ENGENHARIA & OBRAS GUIMARÃES" : "ECOSSISTEMA 360 EM PRODUÇÃO"}
          </span>
          <strong style={{ fontSize: "13px", color: "#0f172a" }}>
            {tituloModulo || "Navegação Rápida entre Módulos Homologados"}
          </strong>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              padding: "5px 12px",
              fontSize: "12px",
              fontWeight: 700,
              color: "#334155",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Printer size={13} /> Imprimir Dossiê A4
          </button>
          <Link
            to="/plataforma"
            style={{
              background: "#0f172a",
              color: "#ffffff",
              borderRadius: "8px",
              padding: "5px 12px",
              fontSize: "12px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            Voltar ao Painel Hoje
          </Link>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          gap: "6px",
          overflowX: "auto",
          paddingBottom: "4px",
        }}
      >
        {modulosVisiveis.map((m) => {
          const ativo = local.pathname === m.slug;
          return (
            <Link
              key={m.slug}
              to={m.slug}
              style={{
                whiteSpace: "nowrap",
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 700,
                textDecoration: "none",
                background: ativo ? m.cor : "#f1f5f9",
                color: ativo ? "#ffffff" : "#334155",
                border: ativo ? `1px solid ${m.cor}` : "1px solid #e2e8f0",
              }}
            >
              {m.curto}
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export const PainelAtalhosExecutivo360: React.FC = () => {
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  const ehGuimaraes = ehGuimaraesConstrutora(site);
  const modulosVisiveis = ehGuimaraes
    ? MODULOS_ESTRATEGICOS_GUIMARAES
    : MODULOS_ESTRATEGICOS_360.filter((m) => ehGama || m.slug !== "/plataforma/consorcios");

  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid var(--p-borda, #e2e8f0)",
        borderRadius: "14px",
        padding: "20px",
        marginTop: "16px",
        marginBottom: "16px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        <div>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: ehGuimaraes ? "#E0531A" : "#059669",
              display: "block",
              marginBottom: "2px",
            }}
          >
            {ehGuimaraes
              ? "Guimarães Construtora · Solidez que constrói. Confiança que realiza."
              : "Auditoria 100% Concluída • IA Soberana GCP • Open Finance • ERP"}
          </span>
          <h2 style={{ margin: 0, fontSize: "18px", color: "#0f172a" }}>
            {ehGuimaraes
              ? "Suíte de Engenharia, Obras e Inteligência Artificial"
              : "Suíte Executiva de Módulos Avançados (Acesso Direto 1-Clique)"}
          </h2>
        </div>
        <span
          style={{
            background: "#dcfce7",
            color: "#166534",
            padding: "4px 12px",
            borderRadius: "999px",
            fontSize: "12px",
            fontWeight: 800,
          }}
        >
          {modulosVisiveis.length} Módulos Técnicos Operacionais
        </span>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(265px, 1fr))",
          gap: "12px",
        }}
      >
        {modulosVisiveis.map((m) => {
          const Icone = m.icone;
          return (
            <div
              key={m.slug}
              style={{
                background: m.bg,
                border: `1px solid ${m.borda}`,
                borderRadius: "10px",
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "10px",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 800,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      color: m.cor,
                    }}
                  >
                    {m.area}
                  </span>
                  <div
                    style={{
                      background: "rgba(255,255,255,0.7)",
                      padding: "5px",
                      borderRadius: "6px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icone size={16} color={m.cor} />
                  </div>
                </div>
                <h3
                  style={{
                    margin: "0 0 6px 0",
                    fontSize: "14px",
                    fontWeight: 800,
                    color: "#0f172a",
                    lineHeight: "1.3",
                  }}
                >
                  {m.curto}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: "12px",
                    color: "#475569",
                    lineHeight: "1.45",
                  }}
                >
                  {m.descricao}
                </p>
              </div>
              <Link
                to={m.slug}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "12px",
                  fontWeight: 800,
                  color: m.cor,
                  textDecoration: "none",
                  marginTop: "6px",
                }}
              >
                Acessar Módulo <ArrowRight size={13} />
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
};
