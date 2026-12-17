import {
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileKey,
  FileText,
  Globe,
  KeyRound,
  Landmark,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Server,
  ShieldCheck,
  UploadCloud,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  armazenarNovoContrato,
  type ContratoAssinadoKytto,
  listarContratosArmazenados,
} from "../lib/contratosArmazenamentoKytto";
import {
  ativarNovaChaveLicenca,
  type InfoLicencaGama,
  obterInfoLicencaAtual,
  redefinirLicencaPadrao,
  simularRenovacaoLicenca,
} from "../lib/licenciamentoKyttoGama";

interface PainelAdminGovernancaErpKyttoProps {
  subAbaAtiva?: string;
  onMudarSubAba?: (subAba: string) => void;
  exibirToast?: (msg: string) => void;
}

export interface EmpresaTenant {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  inscricaoMunicipal: string;
  inscricaoEstadual: string;
  enderecoCompleto: string;
  cep: string;
  cidadeUf: string;
  regimeTributario: string;
  cnoObra?: string;
  notificacaoNumero?: string;
  modulosAtivos: string[];
  usuariosQtd: number;
  status: "ativo" | "bloqueado" | "implantacao";
  dataFundacao: string;
}

export interface UsuarioAcesso {
  id: string;
  nome: string;
  email: string;
  perfilRbac: "admin_master" | "gerente_financeiro" | "comprador_obras" | "supervisor_campo" | "corretor";
  perfilNome: string;
  empresaVinculo: string;
  doisFatoresAtivo: boolean;
  ultimoAcesso: string;
  status: "ativo" | "bloqueado";
}

export interface EventoAuditoria {
  id: string;
  timestamp: string;
  usuarioNome: string;
  modulo: string;
  acao: string;
  detalhe: string;
  ipOrigem: string;
  resultado: "sucesso" | "alerta" | "bloqueado";
}

const EMPRESAS_PADRAO: EmpresaTenant[] = [
  {
    id: "emp-stallone",
    razaoSocial: "E. P. DE SOUZA LTDA",
    nomeFantasia: "Stallone Nutre Sport (SUPLE FORC)",
    cnpj: "56.099.531/0001-38",
    inscricaoMunicipal: "33102",
    inscricaoEstadual: "13.456.789-0",
    notificacaoNumero: "231836",
    enderecoCompleto: "Av. Brasil, Qd 13, Lt 05-A, Nº 923, S, Jardim Rio Preto, Tangará da Serra - MT",
    cep: "78.306-028",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Simples Nacional (Varejo de Suplementos & Nutrição Esportiva)",
    modulosAtivos: ["PDV Balcão", "Loja & E-commerce", "Estoque & Compras", "Financeiro Razão", "Fiscal NFC-e"],
    usuariosQtd: 8,
    status: "ativo",
    dataFundacao: "26/07/2024",
  },
  {
    id: "emp-gama-imobiliaria",
    razaoSocial: "Gama Negócios Imobiliários Ltda",
    nomeFantasia: "Gama Imobiliária (Matriz Tangará)",
    cnpj: "44.821.903/0001-15",
    inscricaoMunicipal: "28150",
    inscricaoEstadual: "ISENTO",
    enderecoCompleto: "Av. Brasil, nº 850, Centro, Tangará da Serra - MT",
    cep: "78.300-000",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Lucro Presumido (ISSQN 2% TGA / CRECI 12.450-J MT)",
    modulosAtivos: ["Imobiliária & CRM", "Crédito Imobiliário", "Portal de Imóveis", "Financeiro Razão", "Fiscal MT"],
    usuariosQtd: 14,
    status: "ativo",
    dataFundacao: "15/03/2018",
  },
  {
    id: "emp-gama-consorcios",
    razaoSocial: "Gama Soluções Financeiras & Consórcios Ltda",
    nomeFantasia: "Gama Consórcios & Correspondente BACEN",
    cnpj: "51.079.580/0001-92",
    inscricaoMunicipal: "29410",
    inscricaoEstadual: "13.789.012-3",
    cnoObra: "51.079.580/001-92",
    enderecoCompleto: "Rua Cel. Celso Rosa, nº 420, Jardim Shangri-lá, Tangará da Serra - MT",
    cep: "78.300-060",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Regime Especial de Tributação (RET 4%)",
    modulosAtivos: ["Construtora & Obras", "Almoxarifado & Compras", "SINAPI-MT", "Financeiro Razão", "Fiscal SPED"],
    usuariosQtd: 22,
    status: "ativo",
    dataFundacao: "10/08/2021",
  },
  {
    id: "emp-resolve",
    razaoSocial: "Gama Patrimonial Manutenção Predial e Reformas Ltda",
    nomeFantasia: "Gama Patrimonial (Assistência & Club)",
    cnpj: "52.184.920/0001-00",
    inscricaoMunicipal: "31205",
    inscricaoEstadual: "13.912.345-6",
    enderecoCompleto: "Av. Tancredo Neves, nº 1150, Centro, Tangará da Serra - MT",
    cep: "78.300-015",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Simples Nacional (Anexo III)",
    modulosAtivos: ["Ordens de Serviço", "Resolve Club", "Técnicos & Frotas", "PDV & TEF", "WhatsApp IA Guimaraes"],
    usuariosQtd: 18,
    status: "ativo",
    dataFundacao: "05/01/2024",
  },
  {
    id: "emp-serrano",
    razaoSocial: "SERRANO CONCRETO E ARTEFATOS DE CIMENTO LTDA",
    nomeFantasia: "Serrano Concreto Usinado & Premoldados",
    cnpj: "51.499.928/0001-01",
    inscricaoMunicipal: "77410",
    inscricaoEstadual: "13.567.890-3",
    enderecoCompleto: "Av. Inácio Bittencourt Cardoso, s/n, Distrito Industrial, Tangará da Serra - MT",
    cep: "78.300-000",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Lucro Presumido (ICMS 17% MT / NBR 7212)",
    modulosAtivos: ["Central Dosagem CCO", "Laboratório Concreto", "Balança Rodoviária", "Frotas Betoneira"],
    usuariosQtd: 28,
    status: "ativo",
    dataFundacao: "14/06/2019",
  },
  {
    id: "emp-servicos",
    razaoSocial: "50.073.355 KYTTO SERVICOS E ESTETICA LTDA",
    nomeFantasia: "Barbearia Kytto Prime",
    cnpj: "50.073.355/0001-89",
    inscricaoMunicipal: "30297",
    inscricaoEstadual: "14.229.191-9",
    enderecoCompleto: "Av. Brasil, nº 500, Centro, Tangará da Serra - MT",
    cep: "78.300-000",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Simples Nacional (MEI / Salão Parceiro)",
    modulosAtivos: ["Agendamentos", "Comandas & Bar", "Clube Assinaturas", "PDV"],
    usuariosQtd: 6,
    status: "ativo",
    dataFundacao: "18/02/2023",
  },
  {
    id: "emp-palatare",
    razaoSocial: "PALATARE PIZZARIA E RESTAURANTE LTDA",
    nomeFantasia: "Palatare Pizzaria & Restaurante",
    cnpj: "31.002.650/0001-08",
    inscricaoMunicipal: "45890",
    inscricaoEstadual: "13.789.456-1",
    enderecoCompleto: "Av. Brasil, nº 850, Centro, Tangará da Serra - MT",
    cep: "78.300-000",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Simples Nacional (Anexo I)",
    modulosAtivos: ["Mesas & Comandas", "KDS Cozinha", "Delivery WhatsApp", "Fiscal NFC-e"],
    usuariosQtd: 16,
    status: "ativo",
    dataFundacao: "11/11/2020",
  },
  {
    id: "emp-agro",
    razaoSocial: "Agropecuária Vale do Parecis Ltda",
    nomeFantasia: "Agropecuária Parecis (Fazendas)",
    cnpj: "43.084.070/0001-88",
    inscricaoMunicipal: "77210",
    inscricaoEstadual: "13.987.654-2",
    enderecoCompleto: "Rodovia MT-358, Km 12, Zona Rural, Tangará da Serra - MT",
    cep: "78.300-970",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Livro Caixa Produtor Rural",
    modulosAtivos: ["Romaneios & Pesagens", "Gestão de Fazendas", "Financeiro Razão"],
    usuariosQtd: 6,
    status: "ativo",
    dataFundacao: "12/04/2025",
  },
];

const USUARIOS_PADRAO: UsuarioAcesso[] = [
  {
    id: "usr-01",
    nome: "Rodrigo Gonçalves",
    email: "rodrigo@guimaraes.kytto.com.br",
    perfilRbac: "admin_master",
    perfilNome: "Administrador Master Global",
    empresaVinculo: "Grupo Gama Patrimonial (Holding)",
    doisFatoresAtivo: true,
    ultimoAcesso: "14/11/2026 12:45",
    status: "ativo",
  },
  {
    id: "usr-02",
    nome: "Mariana Costa",
    email: "mariana.financeiro@guimaraes.kytto.com.br",
    perfilRbac: "gerente_financeiro",
    perfilNome: "Gerente Financeiro & Controladoria",
    empresaVinculo: "Gama Negócios Imobiliários",
    doisFatoresAtivo: true,
    ultimoAcesso: "14/11/2026 11:30",
    status: "ativo",
  },
  {
    id: "usr-03",
    nome: "Eng. Paulo Roberto Siqueira",
    email: "paulo.obras@guimaraes.ind.br",
    perfilRbac: "comprador_obras",
    perfilNome: "Engenheiro Residente & Compras",
    empresaVinculo: "Gama Soluções Financeiras & Consórcios",
    doisFatoresAtivo: true,
    ultimoAcesso: "14/11/2026 10:15",
    status: "ativo",
  },
  {
    id: "usr-04",
    nome: "Marcos Vinicius (Técnico Líder)",
    email: "marcos.tecnico@resolve.kytto.com.br",
    perfilRbac: "supervisor_campo",
    perfilNome: "Supervisor Técnico de Campo",
    empresaVinculo: "Gama Patrimonial",
    doisFatoresAtivo: false,
    ultimoAcesso: "14/11/2026 09:20",
    status: "ativo",
  },
];

const AUDITORIA_PADRAO: EventoAuditoria[] = [
  {
    id: "aud-01",
    timestamp: "14/11/2026 12:35:10",
    usuarioNome: "Rodrigo Gonçalves",
    modulo: "FINANCEIRO",
    acao: "FECHAMENTO_MENSAL_CONFERIDO",
    detalhe: "Congelamento do Razão e apuração de EBITDA em R$ 52.517,28",
    ipOrigem: "177.136.240.12 (Tangará da Serra MT)",
    resultado: "sucesso",
  },
  {
    id: "aud-02",
    timestamp: "14/11/2026 11:20:04",
    usuarioNome: "Mariana Costa",
    modulo: "CONCILIACAO_OFX",
    acao: "IMPORTACAO_EXTRATO_BANCARIO",
    detalhe: "Extrato Sicredi (Ag 0810 / Cta 45892-1) conciliado com 100% de paridade FITID",
    ipOrigem: "177.136.240.12 (Tangará da Serra MT)",
    resultado: "sucesso",
  },
  {
    id: "aud-03",
    timestamp: "14/11/2026 10:05:40",
    usuarioNome: "Eng. Paulo Roberto",
    modulo: "SUPRIMENTOS",
    acao: "APROVACAO_ORDEM_COMPRA",
    detalhe: "Ordem de Compra #OC-2026/089 (Votorantim) de R$ 25.140,00 aprovada",
    ipOrigem: "187.60.110.45 (Cuiabá MT)",
    resultado: "sucesso",
  },
  {
    id: "aud-04",
    timestamp: "14/11/2026 08:30:12",
    usuarioNome: "Guimaraes IA (Sistema)",
    modulo: "WHATSAPP_CLOUD",
    acao: "WEBHOOK_META_SYNC",
    detalhe: "142 templates HSM entregues e sincronizados com a Meta Graph API",
    ipOrigem: "Interno (Cloud Run Kytto)",
    resultado: "sucesso",
  },
];

export default function PainelAdminGovernancaErpKytto({
  subAbaAtiva = "empresas_modulos",
  onMudarSubAba,
  exibirToast,
}: PainelAdminGovernancaErpKyttoProps) {
  const [subAba, setSubAba] = useState<string>(subAbaAtiva);
  const [empresas, setEmpresas] = useState<EmpresaTenant[]>(EMPRESAS_PADRAO);
  const [empresaEditando, setEmpresaEditando] = useState<EmpresaTenant | null>(null);
  const [modalNovaEmpresa, setModalNovaEmpresa] = useState<boolean>(false);
  const [formFiscal, setFormFiscal] = useState({
    razaoSocial: "",
    nomeFantasia: "",
    cnpj: "",
    inscricaoMunicipal: "",
    inscricaoEstadual: "",
    enderecoCompleto: "",
    cep: "",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Simples Nacional",
  });
  const [usuarios, _setUsuarios] = useState<UsuarioAcesso[]>(USUARIOS_PADRAO);
  const [auditoria, _setAuditoria] = useState<EventoAuditoria[]>(AUDITORIA_PADRAO);
  const [infoLicenca, setInfoLicenca] = useState<InfoLicencaGama>(obterInfoLicencaAtual());
  const [chaveNovaInput, setChaveNovaInput] = useState<string>("");
  const [sincronizandoKytto, setSincronizandoKytto] = useState<boolean>(false);
  const [contratos, setContratos] = useState<ContratoAssinadoKytto[]>(() => listarContratosArmazenados());
  const [mostrarModalEnvio, setMostrarModalEnvio] = useState(false);
  const [tituloNovoContrato, setTituloNovoContrato] = useState("");
  const [tipoNovoContrato, setTipoNovoContrato] = useState<any>("prestacao_servicos_software_mensal");
  const [dataAssinaturaNovo, setDataAssinaturaNovo] = useState(new Date().toISOString().split("T")[0]);
  const [nomeArquivoNovo, setNomeArquivoNovo] = useState("");
  const [tamanhoArquivoNovo, setTamanhoArquivoNovo] = useState("");
  const [observacoesNovo, setObservacoesNovo] = useState("");
  const [copiadoHashId, setCopiadoHashId] = useState<string | null>(null);

  useEffect(() => {
    if (subAbaAtiva) setSubAba(subAbaAtiva);
  }, [subAbaAtiva]);

  const mudarAba = (nova: string) => {
    setSubAba(nova);
    onMudarSubAba?.(nova);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* NAVEGAÇÃO DE SUB-ABAS */}
      <div
        style={{
          display: "flex",
          gap: 8,
          background: "#ffffff",
          padding: 8,
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          overflowX: "auto",
        }}
      >
        {[
          { id: "empresas_modulos", label: "Empresas & Instâncias Multi-Tenant", icon: Building2 },
          { id: "governanca", label: "Governança & Controle RBAC", icon: ShieldCheck },
          { id: "licencas_seguranca", label: "Licenciamento & Vigência Kytto", icon: FileKey },
          { id: "contratos_armazenados", label: "Contratos Assinados & Assinatura Mensal", icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const ativo = subAba === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => mudarAba(tab.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                background: ativo ? "#0f172a" : "transparent",
                color: ativo ? "#ffffff" : "#475569",
                fontWeight: ativo ? 700 : 500,
                fontSize: 13,
                cursor: "pointer",
                transition: "all 0.15s ease",
                whiteSpace: "nowrap",
              }}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* ABA 1: EMPRESAS & INSTÂNCIAS MULTI-TENANT */}
      {/* ========================================================================= */}
      {subAba === "empresas_modulos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              background: "#ffffff",
              padding: "20px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <h3 style={{ margin: "0 0 4px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                Estrutura Societária & Instâncias do Ecossistema Gama Patrimonial
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                Isolamento estrito com Row-Level Security (RLS) no PostgreSQL e consolidação contábil automática na
                holding.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFormFiscal({
                  razaoSocial: "",
                  nomeFantasia: "",
                  cnpj: "",
                  inscricaoMunicipal: "",
                  inscricaoEstadual: "",
                  enderecoCompleto: "",
                  cep: "78.300-000",
                  cidadeUf: "Tangará da Serra - MT",
                  regimeTributario: "Simples Nacional",
                });
                setModalNovaEmpresa(true);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 16px",
                borderRadius: 8,
                border: "none",
                background: "#0f172a",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              <Plus size={16} />
              Nova Empresa / Filial
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 18 }}>
            {empresas.map((emp) => (
              <div
                key={emp.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  padding: 22,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h4 style={{ margin: "0 0 2px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                      {emp.nomeFantasia}
                    </h4>
                    <span style={{ fontSize: 12, color: "#64748b" }}>{emp.razaoSocial}</span>
                  </div>
                  <span
                    style={{
                      padding: "3px 10px",
                      borderRadius: 12,
                      fontSize: 11,
                      fontWeight: 800,
                      background: "#dcfce7",
                      color: "#166534",
                    }}
                  >
                    {emp.status.toUpperCase()}
                  </span>
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    padding: "12px 14px",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "#334155",
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 6,
                    }}
                  >
                    <div>
                      <strong>CNPJ:</strong>{" "}
                      <span style={{ fontFamily: "monospace", fontWeight: 700 }}>{emp.cnpj}</span>
                    </div>
                    {emp.notificacaoNumero && (
                      <span
                        style={{
                          fontSize: 10,
                          background: "#fef3c7",
                          color: "#92400e",
                          padding: "1px 6px",
                          borderRadius: 4,
                          fontWeight: 700,
                        }}
                      >
                        Notif. PMT #{emp.notificacaoNumero}
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 2 }}>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        background: "#ecfdf5",
                        border: "1px solid #a7f3d0",
                        padding: "3px 8px",
                        borderRadius: 6,
                      }}
                    >
                      <Landmark size={12} color="#059669" />
                      <span style={{ fontSize: 11, fontWeight: 800, color: "#065f46" }}>
                        IM (Pref. TGA): {emp.inscricaoMunicipal}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        background: "#eff6ff",
                        border: "1px solid #bfdbfe",
                        padding: "3px 8px",
                        borderRadius: 6,
                      }}
                    >
                      <Building2 size={12} color="#2563eb" />
                      <span style={{ fontSize: 11, fontWeight: 800, color: "#1e40af" }}>
                        IE (SEFAZ-MT): {emp.inscricaoEstadual}
                      </span>
                    </div>
                  </div>

                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                    <strong>Endereço:</strong> {emp.enderecoCompleto} (CEP {emp.cep})
                  </div>

                  <div style={{ fontSize: 11, color: "#475569" }}>
                    <strong>Regime Tributário:</strong> {emp.regimeTributario}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                    Módulos ERP Ativos:
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {emp.modulosAtivos.map((mod) => (
                      <span
                        key={mod}
                        style={{
                          padding: "2px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 600,
                          background: "#FFF7ED",
                          color: "#0369a1",
                        }}
                      >
                        ✓ {mod}
                      </span>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    paddingTop: 10,
                    borderTop: "1px solid #f1f5f9",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontSize: 11, color: "#94a3b8" }}>Fundação: {emp.dataFundacao}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmpresaEditando(emp);
                      setFormFiscal({
                        razaoSocial: emp.razaoSocial,
                        nomeFantasia: emp.nomeFantasia,
                        cnpj: emp.cnpj,
                        inscricaoMunicipal: emp.inscricaoMunicipal,
                        inscricaoEstadual: emp.inscricaoEstadual,
                        enderecoCompleto: emp.enderecoCompleto,
                        cep: emp.cep,
                        cidadeUf: emp.cidadeUf,
                        regimeTributario: emp.regimeTributario,
                      });
                    }}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: 12,
                      fontWeight: 600,
                      color: "#475569",
                      cursor: "pointer",
                    }}
                  >
                    Editar Dados Fiscais (IM / IE)
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 2: GOVERNANÇA & CONTROLE RBAC */}
      {/* ========================================================================= */}
      {subAba === "governanca" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* CARDS DE GOVERNANÇA */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Usuários com Acesso</span>
                <Users size={18} color="#0f172a" />
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a" }}>60 Colaboradores</div>
              <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>100% Autenticação Central</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>2FA Obrigatório (WebAuthn)</span>
                <Lock size={18} color="#16a34a" />
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#16a34a" }}>ATIVO</div>
              <span style={{ fontSize: 12, color: "#475569" }}>Biometria & Chaves de Segurança</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Trilha de Auditoria</span>
                <Server size={18} color="#0284c7" />
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a" }}>Audit Trail Imutável</div>
              <span style={{ fontSize: 12, color: "#0284c7" }}>Logs criptografados SHA-256</span>
            </div>
          </div>

          {/* TABELA DE USUÁRIOS E PERFIS RBAC */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
              <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                Usuários com Acesso Administrativo & Perfis Granulares (RBAC)
              </h4>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Nome / E-mail</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Perfil RBAC</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Empresa Vinculada</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>2FA</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Último Acesso</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => (
                  <tr key={u.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, color: "#1e293b" }}>{u.nome}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{u.email}</div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          background: "#e2e8f0",
                          color: "#334155",
                        }}
                      >
                        {u.perfilNome}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", color: "#475569" }}>{u.empresaVinculo}</td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>
                      {u.doisFatoresAtivo ? (
                        <span style={{ color: "#16a34a", fontWeight: 700, fontSize: 12 }}>✓ ATIVO</span>
                      ) : (
                        <span style={{ color: "#d97706", fontSize: 12 }}>Pendente</span>
                      )}
                    </td>
                    <td style={{ padding: "14px 16px", color: "#64748b", fontSize: 12 }}>{u.ultimoAcesso}</td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 10,
                          fontSize: 10,
                          fontWeight: 800,
                          background: "#dcfce7",
                          color: "#166534",
                        }}
                      >
                        ATIVO
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* TRILHA DE AUDITORIA */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
              <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                Trilha de Auditoria Digital (Últimos Registros Imutáveis)
              </h4>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 12 }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                  <th style={{ padding: "10px 14px", fontWeight: 700 }}>Data / Hora</th>
                  <th style={{ padding: "10px 14px", fontWeight: 700 }}>Usuário</th>
                  <th style={{ padding: "10px 14px", fontWeight: 700 }}>Módulo & Ação</th>
                  <th style={{ padding: "10px 14px", fontWeight: 700 }}>Detalhe Operacional</th>
                  <th style={{ padding: "10px 14px", fontWeight: 700 }}>IP Origem</th>
                </tr>
              </thead>
              <tbody>
                {auditoria.map((aud) => (
                  <tr key={aud.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 14px", color: "#64748b" }}>{aud.timestamp}</td>
                    <td style={{ padding: "12px 14px", fontWeight: 700, color: "#1e293b" }}>{aud.usuarioNome}</td>
                    <td style={{ padding: "12px 14px" }}>
                      <span style={{ fontWeight: 700, color: "#0284c7" }}>{aud.modulo}</span>: {aud.acao}
                    </td>
                    <td style={{ padding: "12px 14px", color: "#334155" }}>{aud.detalhe}</td>
                    <td style={{ padding: "12px 14px", color: "#64748b", fontSize: 11 }}>{aud.ipOrigem}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 3: LICENCIAMENTO KYTTO & CRIPTOGRAFIA */}
      {/* ========================================================================= */}
      {subAba === "licencas_seguranca" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* BANNER PRINCIPAL DE LICENCIAMENTO KYTTO SOVEREIGN */}
          <div
            style={{
              background: "#ffffff",
              padding: "24px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: 6,
                      background: "#f1f5f9",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                    }}
                  >
                    {infoLicenca.planoNome.toUpperCase()}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: 6,
                      background:
                        infoLicenca.status === "ativa"
                          ? "#dcfce7"
                          : infoLicenca.status === "aviso_vencimento"
                            ? "#fef3c7"
                            : "#fee2e2",
                      color:
                        infoLicenca.status === "ativa"
                          ? "#166534"
                          : infoLicenca.status === "aviso_vencimento"
                            ? "#92400e"
                            : "#991b1b",
                    }}
                  >
                    ● {infoLicenca.statusNome.toUpperCase()}
                  </span>
                </div>
                <h3 style={{ margin: "0 0 4px 0", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
                  Licença de Software Kytto Sovereign · Gama Patrimonial
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                  Empresa Gestora de Sistemas: <strong>{infoLicenca.empresaGestoraNome}</strong> · Domínio:{" "}
                  <strong>{infoLicenca.dominio}</strong>
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button
                  type="button"
                  disabled={sincronizandoKytto}
                  onClick={() => {
                    setSincronizandoKytto(true);
                    setTimeout(() => {
                      setSincronizandoKytto(false);
                      const atual = obterInfoLicencaAtual();
                      setInfoLicenca(atual);
                      exibirToast?.("Licença sincronizada com sucesso junto a kytto.com.br.");
                    }, 600);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: sincronizandoKytto ? "not-allowed" : "pointer",
                  }}
                >
                  <RefreshCw size={14} className={sincronizandoKytto ? "spin" : ""} />
                  {sincronizandoKytto ? "Sincronizando..." : "Sincronizar com kytto.com.br"}
                </button>
              </div>
            </div>

            {/* CARDS DE DESTAQUE DA LICENÇA */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 16, border: "1px solid #e2e8f0" }}>
                <div
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}
                >
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Controle de Validade</span>
                  <Clock size={16} color="#0f172a" />
                </div>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 800,
                    color: infoLicenca.status === "expirada" ? "#dc2626" : "#0f172a",
                  }}
                >
                  {infoLicenca.diasRestantes} dias restantes
                </div>
                <div style={{ fontSize: 12, color: "#059669", fontWeight: 700, marginTop: 4 }}>
                  Vencimento: {infoLicenca.validoAteFormatado}
                </div>
                <span style={{ fontSize: 11, color: "#94a3b8" }}>Monitoramento em tempo real</span>
              </div>

              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 16, border: "1px solid #e2e8f0" }}>
                <div
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}
                >
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Chave Criptográfica HMAC</span>
                  <KeyRound size={16} color="#0284c7" />
                </div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    color: "#0f172a",
                    fontFamily: "monospace",
                    wordBreak: "break-all",
                  }}
                >
                  {infoLicenca.chaveMascarada}
                </div>
                <div style={{ fontSize: 12, color: "#0284c7", fontWeight: 700, marginTop: 4 }}>
                  Assinatura: SHA-256 Kytto Sovereign
                </div>
                <span style={{ fontSize: 11, color: "#94a3b8" }}>Deploy: {infoLicenca.modoDeploy}</span>
              </div>

              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 16, border: "1px solid #e2e8f0" }}>
                <div
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}
                >
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>
                    Integração Kytto Multi-Business
                  </span>
                  <Globe size={16} color="#16a34a" />
                </div>
                <div style={{ fontSize: 16, fontWeight: 800, color: "#16a34a" }}>CONECTADO & HOMOLOGADO</div>
                <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
                  Servidor: kytto.com.br (Git agro-open)
                </div>
                <span style={{ fontSize: 11, color: "#94a3b8" }}>Última sinc: {infoLicenca.sincronizadoEm}</span>
              </div>
            </div>

            {/* LIMITES E COTAS CONTRATADAS */}
            <div style={{ background: "#ffffff", borderRadius: 10, border: "1px solid #e2e8f0", padding: 16 }}>
              <h4
                style={{
                  margin: "0 0 12px 0",
                  fontSize: 14,
                  fontWeight: 800,
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Layers size={16} color="#0284c7" />
                Cotas & Capacidade Autorizada do Plano Enterprise
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                <div style={{ padding: "10px 12px", background: "#f8fafc", borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>WhatsApp Multi-Instância</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    3 / {infoLicenca.limites.maxInstanciasWhatsapp} instâncias
                  </div>
                  <span style={{ fontSize: 11, color: "#16a34a" }}>7 disponíveis</span>
                </div>
                <div style={{ padding: "10px 12px", background: "#f8fafc", borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Filiais / Unidades</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    4 / {infoLicenca.limites.maxLojasUnidades} unidades
                  </div>
                  <span style={{ fontSize: 11, color: "#16a34a" }}>Holding Gama</span>
                </div>
                <div style={{ padding: "10px 12px", background: "#f8fafc", borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Usuários Simultâneos</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    18 / {infoLicenca.limites.maxUsuariosAtivos} ativos
                  </div>
                  <span style={{ fontSize: 11, color: "#16a34a" }}>RBAC Habilitado</span>
                </div>
                <div style={{ padding: "10px 12px", background: "#f8fafc", borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Cota IA Guimaraes Mensal</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>15M tokens/mês</div>
                  <span style={{ fontSize: 11, color: "#0284c7" }}>Claude + Gemini</span>
                </div>
              </div>
            </div>

            {/* MÓDULOS LIBERADOS */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 8 }}>
                Módulos Oficiais Liberados no Ecossistema Kytto:
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {[
                  "Imobiliária & CRM 360",
                  "Mesa de Consórcios BACEN",
                  "Resolve Club Manutenção Predial",
                  "SINAPI Obras & Custos MT",
                  "Financeiro Razão & EBITDA",
                  "IA Advisor Executivo",
                  "IA Guimaraes Atendimento WhatsApp",
                  "WAHA Gateway Oficial",
                  "Holding & Consolidação Societária",
                ].map((mod) => (
                  <span
                    key={mod}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "4px 10px",
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 700,
                      background: "#f0fdf4",
                      color: "#166534",
                      border: "1px solid #bbf7d0",
                    }}
                  >
                    <CheckCircle2 size={12} color="#16a34a" />
                    {mod}
                  </span>
                ))}
              </div>
            </div>

            {/* FORMULÁRIO DE ATIVAÇÃO / RENOVAÇÃO DE CHAVE */}
            <div style={{ background: "#f8fafc", padding: 16, borderRadius: 10, border: "1px dashed #cbd5e1" }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>
                Renovação ou Ativação de Nova Chave de Licença Kytto
              </div>
              <p style={{ margin: "0 0 10px 0", fontSize: 12, color: "#64748b" }}>
                Insira a chave criptográfica emitida pela empresa gestora Kytto Sistemas (iniciando com{" "}
                <code>KYTTO-LIC.</code>) para atualizar limites e estender a vigência temporal.
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                <input
                  type="text"
                  placeholder="Cole aqui a chave KYTTO-LIC.payload.assinatura..."
                  value={chaveNovaInput}
                  onChange={(e) => setChaveNovaInput(e.target.value)}
                  style={{
                    flex: 1,
                    minWidth: 280,
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                    fontFamily: "monospace",
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!chaveNovaInput.trim()) {
                      exibirToast?.("Por favor, cole a chave de licença Kytto.");
                      return;
                    }
                    const res = ativarNovaChaveLicenca(chaveNovaInput.trim());
                    setInfoLicenca(res.info);
                    if (res.sucesso) {
                      setChaveNovaInput("");
                      exibirToast?.(res.mensagem);
                    } else {
                      exibirToast?.(`Erro: ${res.mensagem}`);
                    }
                  }}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0f172a",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  Ativar Nova Chave
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const renovada = simularRenovacaoLicenca(365);
                    setInfoLicenca(renovada);
                    exibirToast?.(
                      `Licença renovada com sucesso! Válida até ${renovada.validoAteFormatado} (+${renovada.diasRestantes} dias).`,
                    );
                  }}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #c6a15b",
                    background: "#fffbeb",
                    color: "#92400e",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  + Estender Validade (+365d)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const padrao = redefinirLicencaPadrao();
                    setInfoLicenca(padrao);
                    exibirToast?.("Licença oficial padrão Kytto restaurada.");
                  }}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#64748b",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  Restaurar Padrão
                </button>
              </div>
            </div>
          </div>

          {/* CARTÕES DO CERTIFICADO DIGITAL */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Certificado e-CNPJ A1</span>
                <CheckCircle2 size={18} color="#16a34a" />
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#16a34a" }}>VÁLIDO & ATIVO</div>
              <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
                Emissor: AC Serasa Experian v5 (ICP-Brasil)
              </div>
              <div style={{ fontSize: 12, color: "#059669", fontWeight: 700, marginTop: 2 }}>
                Expira em: 28/10/2027 (348 dias restantes)
              </div>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Conexão SEFAZ-MT (NF-e/NFC-e)</span>
                <Zap size={18} color="#0284c7" />
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#0284c7" }}>ONLINE (38ms)</div>
              <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
                Webservice: https://nfe.sefaz.mt.gov.br
              </div>
              <div style={{ fontSize: 12, color: "#16a34a", fontWeight: 700, marginTop: 2 }}>
                Transmissão síncrona habilitada
              </div>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>NFS-e Prefeitura Tangará</span>
                <Landmark size={18} color="#059669" />
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#059669" }}>OPERACIONAL</div>
              <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
                Padrão ABRASF 2.04 · ISSQN 2% Automático
              </div>
              <div style={{ fontSize: 12, color: "#16a34a", fontWeight: 700, marginTop: 2 }}>
                Emissão instantânea sem fila
              </div>
            </div>
          </div>

          {/* PAINEL DE BACKUP E SEGURANÇA */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}>
            <h4 style={{ margin: "0 0 10px 0", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
              Criptografia em Repouso, Trânsito & Backups Diários em Nuvem
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div style={{ background: "#f8fafc", borderRadius: 8, padding: 14 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a", marginBottom: 4 }}>
                  Criptografia de Ponta a Ponta
                </div>
                <p style={{ margin: 0, fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                  Tabelas com RLS protegidas com chaves AES-256 no banco PostgreSQL e certificados TLS 1.3 com Perfect
                  Forward Secrecy em todas as conexões externas.
                </p>
              </div>

              <div style={{ background: "#f8fafc", borderRadius: 8, padding: 14 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a", marginBottom: 4 }}>
                  Snapshot Diário Automatizado
                </div>
                <p style={{ margin: 0, fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                  Backups contínuos gravados às 03:00 em bucket GCS com retenção versionada de 90 dias e validação de
                  restauração automatizada.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA: CONTRATOS ASSINADOS & CLIENTE MENSAL DA KYTTO */}
      {subAba === "contratos_armazenados" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* CARD DE CLIENTE ATIVO MENSAL DA KYTTO */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              border: "1px solid #e2e8f0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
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
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <span
                    style={{
                      background: "#dcfce7",
                      color: "#166534",
                      fontWeight: 800,
                      fontSize: 11,
                      padding: "2px 8px",
                      borderRadius: 6,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <CheckCircle2 size={12} /> CLIENTE ATIVO MENSAL
                  </span>
                  <span
                    style={{
                      background: "#f1f5f9",
                      color: "#334155",
                      fontWeight: 700,
                      fontSize: 11,
                      padding: "2px 8px",
                      borderRadius: 6,
                    }}
                  >
                    PLANO ENTERPRISE SOVEREIGN
                  </span>
                </div>
                <h3 style={{ margin: "0 0 6px 0", fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
                  Gama Patrimonial · Cliente do Sistema Kytto
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                  Empresa Gestora de Sistemas: <strong>KYTTO SISTEMAS INTELIGENTES LTDA (kytto.com.br)</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setMostrarModalEnvio(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  background: "#0f172a",
                  color: "#ffffff",
                  border: "none",
                  padding: "10px 18px",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <UploadCloud size={16} /> Enviar Contrato Assinado
              </button>
            </div>

            {/* GRID DE INFORMAÇÕES DE FATURAMENTO MENSAL */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 16,
                marginTop: 20,
              }}
            >
              <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  Mensalidade do Software
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
                  R$ 2.490,00 <span style={{ fontSize: 12, fontWeight: 500, color: "#64748b" }}>/ mês</span>
                </div>
                <div style={{ fontSize: 11, color: "#166534", fontWeight: 600, marginTop: 4 }}>
                  Modalidade Recorrente
                </div>
              </div>

              <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  Dia de Vencimento
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>Todo dia 10</div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Próxima fatura: 10/01/2027</div>
              </div>

              <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  Status Financeiro
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#166534", marginTop: 4 }}>Regular / Em Dia</div>
                <div style={{ fontSize: 11, color: "#166534", marginTop: 4 }}>Faturamento Direto Kytto</div>
              </div>

              <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  Contratos Armazenados
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
                  {contratos.length} no Cofre Digital
                </div>
                <div style={{ fontSize: 11, color: "#0284c7", marginTop: 4 }}>Fixados com Hash SHA-256</div>
              </div>
            </div>
          </div>

          {/* LISTA DE CONTRATOS ASSINADOS E FIXADOS */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              border: "1px solid #e2e8f0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h4 style={{ margin: "0 0 4px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                  Cofre Digital Permanente de Contratos Assinados
                </h4>
                <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                  Todos os instrumentos contratuais, termos e aditivos firmados permanecem permanentemente fixados no
                  sistema sob guarda perpétua (MP 2.200-2/2001 e Lei 14.063/2020).
                </p>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {contratos.map((c) => (
                <div
                  key={c.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: 18,
                    background: "#ffffff",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      flexWrap: "wrap",
                      gap: 12,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 280 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>{c.numeroContrato}</span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 6,
                            background: "#FFF7ED",
                            color: "#0369a1",
                          }}
                        >
                          {c.tipoNome}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 6,
                            background: "#dcfce7",
                            color: "#166534",
                          }}
                        >
                          ● {c.statusNome}
                        </span>
                      </div>

                      <h5 style={{ margin: "0 0 6px 0", fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
                        {c.titulo}
                      </h5>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 12, color: "#475569" }}>
                        <div>
                          Assinado em: <strong>{c.dataAssinatura}</strong>
                        </div>
                        <div>
                          Vigência: <strong>{c.vigencia}</strong>
                        </div>
                        <div>
                          Valor: <strong>{c.valorMensalFormatado}</strong>
                        </div>
                        <div>
                          Arquivo: <strong>{c.arquivoNome}</strong> ({c.arquivoTamanho})
                        </div>
                      </div>

                      {/* HASH SHA-256 */}
                      <div
                        style={{
                          marginTop: 10,
                          padding: "6px 10px",
                          background: "#f8fafc",
                          border: "1px solid #e2e8f0",
                          borderRadius: 6,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                          fontSize: 11,
                          fontFamily: "monospace",
                          color: "#334155",
                          maxWidth: "100%",
                          wordBreak: "break-all",
                        }}
                      >
                        <ShieldCheck size={14} color="#059669" />
                        <span>SHA-256: {c.hashSha256}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(c.hashSha256);
                            setCopiadoHashId(c.id);
                            setTimeout(() => setCopiadoHashId(null), 2000);
                          }}
                          style={{
                            background: "transparent",
                            border: "none",
                            cursor: "pointer",
                            padding: 2,
                            color: copiadoHashId === c.id ? "#059669" : "#64748b",
                          }}
                          title="Copiar Hash"
                        >
                          {copiadoHashId === c.id ? <CheckCircle2 size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    </div>

                    {/* AÇÕES DE DOWNLOAD */}
                    <div style={{ display: "flex", gap: 8 }}>
                      <a
                        href={c.arquivoUrl}
                        download={c.arquivoNome}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "8px 14px",
                          borderRadius: 6,
                          background: "#0f172a",
                          color: "#ffffff",
                          textDecoration: "none",
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        <Download size={14} /> Baixar PDF Assinado
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* MODAL / SEÇÃO DE ENVIO DE NOVO CONTRATO ASSINADO */}
          {mostrarModalEnvio && (
            <div
              style={{
                background: "#f0fdf4",
                borderRadius: 12,
                padding: 24,
                border: "1px solid #bbf7d0",
                boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <UploadCloud size={20} color="#166534" />
                  <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#166534" }}>
                    Fixar Novo Contrato Assinado no Cofre Permanente
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setMostrarModalEnvio(false)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
                >
                  <X size={18} />
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#1e293b", marginBottom: 4 }}>
                    Título do Instrumento Contratual
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Contrato de Prestação de Serviços, Termo Aditivo nº 02..."
                    value={tituloNovoContrato}
                    onChange={(e) => setTituloNovoContrato(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#1e293b", marginBottom: 4 }}>
                    Tipo de Documento
                  </label>
                  <select
                    value={tipoNovoContrato}
                    onChange={(e) => setTipoNovoContrato(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      background: "#ffffff",
                    }}
                  >
                    <option value="prestacao_servicos_software_mensal">
                      Prestação de Serviços & Licenciamento Mensal
                    </option>
                    <option value="aditivo_contratual">Termo Aditivo Contratual</option>
                    <option value="termo_adesao">Termo de Adesão & Homologação</option>
                    <option value="licenciamento_sovereign">Licenciamento Sovereign</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#1e293b", marginBottom: 4 }}>
                    Data de Assinatura
                  </label>
                  <input
                    type="date"
                    value={dataAssinaturaNovo}
                    onChange={(e) => setDataAssinaturaNovo(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#1e293b", marginBottom: 4 }}>
                    Arquivo do Contrato Assinado (PDF ou Imagem)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setNomeArquivoNovo(file.name);
                        setTamanhoArquivoNovo(`${Math.round(file.size / 1024)} KB`);
                      }
                    }}
                    style={{
                      width: "100%",
                      padding: "6px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                      background: "#ffffff",
                    }}
                  />
                </div>
              </div>

              <div style={{ marginTop: 12 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#1e293b", marginBottom: 4 }}>
                  Observações e Signatários
                </label>
                <input
                  type="text"
                  placeholder="Signatários, dados complementares de homologação..."
                  value={observacoesNovo}
                  onChange={(e) => setObservacoesNovo(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  onClick={() => setMostrarModalEnvio(false)}
                  style={{
                    padding: "8px 16px",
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
                  type="button"
                  onClick={() => {
                    if (!tituloNovoContrato.trim()) {
                      alert("Por favor, preencha o título do contrato.");
                      return;
                    }
                    armazenarNovoContrato({
                      titulo: tituloNovoContrato,
                      tipo: tipoNovoContrato,
                      dataAssinatura: dataAssinaturaNovo,
                      arquivoNome: nomeArquivoNovo || `Contrato_Assinado_${Date.now().toString(36)}.pdf`,
                      arquivoTamanho: tamanhoArquivoNovo || "95 KB",
                      observacoes: observacoesNovo || "Documento fixado permanentemente no sistema.",
                    });
                    setContratos(listarContratosArmazenados());
                    setMostrarModalEnvio(false);
                    setTituloNovoContrato("");
                    setNomeArquivoNovo("");
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#166534",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <ShieldCheck size={16} /> Fixar e Armazenar no Cofre
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL DE EDIÇÃO DE DADOS FISCAIS DA EMPRESA (IM E IE) */}
      {(empresaEditando || modalNovaEmpresa) && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.7)",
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
              borderRadius: 12,
              padding: 24,
              maxWidth: 580,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ background: "#0284c7", color: "#ffffff", padding: 6, borderRadius: 6 }}>
                  <Building2 size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    {empresaEditando
                      ? `Editar Dados Fiscais: ${empresaEditando.nomeFantasia}`
                      : "Cadastrar Nova Empresa / Filial"}
                  </h3>
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    Inscrição Municipal (Prefeitura TGA) & Inscrição Estadual (SEFAZ-MT)
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEmpresaEditando(null);
                  setModalNovaEmpresa(false);
                }}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Nome Fantasia *
                  </label>
                  <input
                    type="text"
                    value={formFiscal.nomeFantasia}
                    onChange={(e) => setFormFiscal({ ...formFiscal, nomeFantasia: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Razão Social Oficial *
                  </label>
                  <input
                    type="text"
                    value={formFiscal.razaoSocial}
                    onChange={(e) => setFormFiscal({ ...formFiscal, razaoSocial: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  CNPJ *
                </label>
                <input
                  type="text"
                  value={formFiscal.cnpj}
                  onChange={(e) => setFormFiscal({ ...formFiscal, cnpj: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                    fontFamily: "monospace",
                    fontWeight: 700,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div style={{ background: "#f0fdf4", padding: 10, borderRadius: 8, border: "1px solid #bbf7d0" }}>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 800, color: "#166534", marginBottom: 4 }}>
                    🏛️ Inscrição Municipal (IM) *
                  </label>
                  <input
                    type="text"
                    value={formFiscal.inscricaoMunicipal}
                    onChange={(e) => setFormFiscal({ ...formFiscal, inscricaoMunicipal: e.target.value })}
                    placeholder="Ex: 33102"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #86efac",
                      fontSize: 13,
                      fontWeight: 800,
                      color: "#14532d",
                    }}
                  />
                  <span style={{ fontSize: 10, color: "#15803d", marginTop: 2, display: "block" }}>
                    Secretaria da Fazenda de Tangará da Serra
                  </span>
                </div>

                <div style={{ background: "#eff6ff", padding: 10, borderRadius: 8, border: "1px solid #bfdbfe" }}>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 800, color: "#1e40af", marginBottom: 4 }}>
                    🏢 Inscrição Estadual (IE) *
                  </label>
                  <input
                    type="text"
                    value={formFiscal.inscricaoEstadual}
                    onChange={(e) => setFormFiscal({ ...formFiscal, inscricaoEstadual: e.target.value })}
                    placeholder="Ex: 13.456.789-0 ou ISENTO"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #93c5fd",
                      fontSize: 13,
                      fontWeight: 800,
                      color: "#1e3a8a",
                    }}
                  />
                  <span style={{ fontSize: 10, color: "#1d4ed8", marginTop: 2, display: "block" }}>
                    SEFAZ-MT (ICMS / Sped Fiscal)
                  </span>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Endereço Completo do Estabelecimento
                </label>
                <input
                  type="text"
                  value={formFiscal.enderecoCompleto}
                  onChange={(e) => setFormFiscal({ ...formFiscal, enderecoCompleto: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    CEP
                  </label>
                  <input
                    type="text"
                    value={formFiscal.cep}
                    onChange={(e) => setFormFiscal({ ...formFiscal, cep: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Regime Tributário
                  </label>
                  <select
                    value={formFiscal.regimeTributario}
                    onChange={(e) => setFormFiscal({ ...formFiscal, regimeTributario: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value="Simples Nacional">Simples Nacional</option>
                    <option value="Lucro Presumido">Lucro Presumido</option>
                    <option value="Lucro Real">Lucro Real</option>
                    <option value="Regime Especial de Tributação (RET 4%)">Regime Especial (RET 4%)</option>
                    <option value="MEI / Salão Parceiro">MEI / Salão Parceiro</option>
                    <option value="Livro Caixa Produtor Rural">Livro Caixa Produtor Rural</option>
                  </select>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
              <button
                type="button"
                onClick={() => {
                  setEmpresaEditando(null);
                  setModalNovaEmpresa(false);
                }}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (empresaEditando) {
                    const atualizadas = empresas.map((e) =>
                      e.id === empresaEditando.id
                        ? {
                            ...e,
                            nomeFantasia: formFiscal.nomeFantasia || e.nomeFantasia,
                            razaoSocial: formFiscal.razaoSocial || e.razaoSocial,
                            cnpj: formFiscal.cnpj || e.cnpj,
                            inscricaoMunicipal: formFiscal.inscricaoMunicipal || e.inscricaoMunicipal,
                            inscricaoEstadual: formFiscal.inscricaoEstadual || e.inscricaoEstadual,
                            enderecoCompleto: formFiscal.enderecoCompleto || e.enderecoCompleto,
                            cep: formFiscal.cep || e.cep,
                            regimeTributario: formFiscal.regimeTributario || e.regimeTributario,
                          }
                        : e,
                    );
                    setEmpresas(atualizadas);
                    exibirToast?.(
                      `Dados fiscais de ${formFiscal.nomeFantasia} atualizados com sucesso (IM: ${formFiscal.inscricaoMunicipal}, IE: ${formFiscal.inscricaoEstadual}).`,
                    );
                  } else {
                    const novaEmp: EmpresaTenant = {
                      id: `emp-${Date.now().toString(36)}`,
                      nomeFantasia: formFiscal.nomeFantasia || "Nova Empresa",
                      razaoSocial: formFiscal.razaoSocial || "Nova Empresa Ltda",
                      cnpj: formFiscal.cnpj || "00.000.000/0001-00",
                      inscricaoMunicipal: formFiscal.inscricaoMunicipal || "00000",
                      inscricaoEstadual: formFiscal.inscricaoEstadual || "ISENTO",
                      enderecoCompleto: formFiscal.enderecoCompleto || "Tangará da Serra - MT",
                      cep: formFiscal.cep || "78.300-000",
                      cidadeUf: formFiscal.cidadeUf || "Tangará da Serra - MT",
                      regimeTributario: formFiscal.regimeTributario,
                      modulosAtivos: ["Financeiro Razão", "Fiscal MT"],
                      usuariosQtd: 2,
                      status: "ativo",
                      dataFundacao: new Date().toLocaleDateString("pt-BR"),
                    };
                    setEmpresas([novaEmp, ...empresas]);
                    exibirToast?.(`Empresa ${novaEmp.nomeFantasia} cadastrada com sucesso!`);
                  }
                  setEmpresaEditando(null);
                  setModalNovaEmpresa(false);
                }}
                style={{
                  padding: "8px 18px",
                  borderRadius: 6,
                  border: "none",
                  background: "#0284c7",
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Save size={14} />
                Salvar Cadastro Fiscal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
