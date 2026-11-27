import {
  Building2,
  CheckCircle2,
  FileKey,
  Landmark,
  Lock,
  Plus,
  Save,
  Server,
  ShieldCheck,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";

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
    id: "emp-casanossa",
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
    id: "emp-casanova",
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
    modulosAtivos: ["Ordens de Serviço", "Resolve Club", "Técnicos & Frotas", "PDV & TEF", "WhatsApp IA Casito"],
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
    email: "rodrigo@nossacasa.kytto.com.br",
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
    email: "mariana.financeiro@nossacasa.kytto.com.br",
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
    email: "paulo.obras@casanova.ind.br",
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
    usuarioNome: "Casito IA (Sistema)",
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
          { id: "licencas_seguranca", label: "Licenciamento A1 & Criptografia", icon: FileKey },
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
                          background: "#e0f2fe",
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
      {/* ABA 3: LICENCIAMENTO A1 & CRIPTOGRAFIA */}
      {/* ========================================================================= */}
      {subAba === "licencas_seguranca" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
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
