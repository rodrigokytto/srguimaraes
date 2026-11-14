import { Building2, CheckCircle2, FileKey, Landmark, Lock, Plus, Server, ShieldCheck, Users, Zap } from "lucide-react";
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
  cidadeUf: string;
  regimeTributario: string;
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
    id: "emp-casanossa",
    razaoSocial: "CasaNossa Negócios Imobiliários Ltda",
    nomeFantasia: "CasaNossa Imobiliária (Matriz Tangará)",
    cnpj: "01.234.567/0001-89",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Lucro Presumido (ISS 2% TGA)",
    modulosAtivos: ["Imobiliária & CRM", "Crédito Imobiliário", "Portal de Imóveis", "Financeiro Razão", "Fiscal MT"],
    usuariosQtd: 14,
    status: "ativo",
    dataFundacao: "15/03/2018",
  },
  {
    id: "emp-casanova",
    razaoSocial: "CasaNova Construtora e Incorporadora Ltda",
    nomeFantasia: "CasaNova Construtora & Engenharia",
    cnpj: "01.234.567/0002-60",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Regime Especial de Tributação (RET 4%)",
    modulosAtivos: ["Construtora & Obras", "Almoxarifado & Compras", "SINAPI-MT", "Financeiro Razão", "Fiscal SPED"],
    usuariosQtd: 22,
    status: "ativo",
    dataFundacao: "10/08/2021",
  },
  {
    id: "emp-resolve",
    razaoSocial: "Resolve Casa Nova Manutenção Predial e Reformas Ltda",
    nomeFantasia: "Resolve Casa Nova (Assistência & Club)",
    cnpj: "01.234.567/0003-41",
    cidadeUf: "Tangará da Serra - MT",
    regimeTributario: "Simples Nacional (Anexo III)",
    modulosAtivos: ["Ordens de Serviço", "Resolve Club", "Técnicos & Frotas", "PDV & TEF", "WhatsApp IA Casito"],
    usuariosQtd: 18,
    status: "ativo",
    dataFundacao: "05/01/2024",
  },
  {
    id: "emp-agro",
    razaoSocial: "Agropecuária Vale do Parecis Ltda",
    nomeFantasia: "Agropecuária Parecis (Fazendas)",
    cnpj: "01.234.567/0004-22",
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
    empresaVinculo: "Holding CasaNossa Grupo",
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
    empresaVinculo: "CasaNossa Imobiliária",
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
    empresaVinculo: "CasaNova Construtora",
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
    empresaVinculo: "Resolve Casa Nova",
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
    ipOrigem: "Interno (Cloud Run GCP)",
    resultado: "sucesso",
  },
];

export default function PainelAdminGovernancaErpKytto({
  subAbaAtiva = "empresas_modulos",
  onMudarSubAba,
  exibirToast,
}: PainelAdminGovernancaErpKyttoProps) {
  const [subAba, setSubAba] = useState<string>(subAbaAtiva);
  const [empresas, _setEmpresas] = useState<EmpresaTenant[]>(EMPRESAS_PADRAO);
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
                Estrutura Societária & Instâncias do Ecossistema CasaNossa
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                Isolamento estrito com Row-Level Security (RLS) no PostgreSQL e consolidação contábil automática na
                holding.
              </p>
            </div>
            <button
              type="button"
              onClick={() => exibirToast?.("Adicionar nova empresa / filial ao ecossistema.")}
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
                    padding: "10px 14px",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "#334155",
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  <div>
                    <strong>CNPJ:</strong> {emp.cnpj} ({emp.cidadeUf})
                  </div>
                  <div>
                    <strong>Regime Tributário:</strong> {emp.regimeTributario}
                  </div>
                  <div>
                    <strong>Usuários Ativos:</strong> {emp.usuariosQtd} colaboradores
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
                    onClick={() => exibirToast?.(`Configurações de ${emp.nomeFantasia} abertas.`)}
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
                    Gerenciar Parâmetros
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
    </div>
  );
}
