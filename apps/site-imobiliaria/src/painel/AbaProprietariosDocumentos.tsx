import {
  AlertCircle,
  Archive,
  Clock,
  Download,
  ExternalLink,
  FileCheck,
  FileText,
  FileUp,
  QrCode,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { ModalFichaOficialAutorizacao } from "../components/ModalFichaOficialAutorizacao";
import type { DadosImovel } from "../lib/api";

export interface ItemDocumentoProprietario {
  id: string;
  tipo: string;
  nome: string;
  obrigatorio: boolean;
  status: "anexado" | "pendente" | "vencido" | "em_analise";
  arquivoUrl?: string;
  arquivoNome?: string;
  atualizadoEm?: string;
  observacao?: string;
}

export interface ItemCertidaoImovel {
  id: string;
  tipo: string;
  nome: string;
  orgaoEmissor: string;
  status: "anexado" | "pendente" | "vencido" | "dispensado";
  arquivoUrl?: string;
  arquivoNome?: string;
  tamanhoMb?: number;
  dataValidade?: string;
  atualizadoEm?: string;
}

export interface DadosProprietarioCompleto {
  pessoaId?: string;
  nome: string;
  cpfCnpj: string;
  rg?: string;
  orgaoEmissor?: string;
  estadoCivil?: string;
  regimeBens?: string;
  conjugeNome?: string;
  conjugeCpf?: string;
  telefone?: string;
  whatsapp?: string;
  email?: string;
  tipoTitularidade: "proprietario_registral" | "promitente_vendedor" | "inventariante" | "procurador";
  participacaoPct: number;
  documentos: ItemDocumentoProprietario[];
}

export interface DossieImovelUnificado {
  proprietarios: DadosProprietarioCompleto[];
  certidoesImovel: ItemCertidaoImovel[];
  statusConformidade: "apto_venda" | "pendente_certidoes" | "bloqueio_registral";
  observacoesJuridicas?: string;
  cartorioRegistro?: string;
  numeroMatricula?: string;
  inscricaoMunicipalIptu?: string;
  ultimaAtualizacaoDossie?: string;
}

interface AbaProprietariosDocumentosProps {
  imovelId?: string;
  codigoImovel: string;
  dados: DadosImovel;
  aoMudar: (campo: string, valor: unknown) => void;
}

const DOCUMENTOS_PADRAO_PROPRIETARIO: Omit<ItemDocumentoProprietario, "id">[] = [
  {
    tipo: "rg_cnh",
    nome: "Documento de Identidade com Foto (RG ou CNH)",
    obrigatorio: true,
    status: "pendente",
  },
  {
    tipo: "cpf",
    nome: "Comprovante de Inscrição no CPF / Situação Cadastral",
    obrigatorio: true,
    status: "pendente",
  },
  {
    tipo: "estado_civil",
    nome: "Certidão de Casamento / Nascimento / Pacto Antenupcial",
    obrigatorio: true,
    status: "pendente",
  },
  {
    tipo: "doc_conjuge",
    nome: "Documentos Pessoais do Cônjuge (RG/CPF)",
    obrigatorio: true,
    status: "pendente",
  },
  {
    tipo: "procuracao",
    nome: "Procuração Pública com Poderes Específicos (se procurador)",
    obrigatorio: false,
    status: "pendente",
    observacao: "Dispensado quando proprietário assina diretamente",
  },
  {
    tipo: "cnd_federal",
    nome: "Certidão Negativa de Débitos Federais e Previdenciários (RFB/PGFN)",
    obrigatorio: true,
    status: "pendente",
  },
  {
    tipo: "cndt_trabalhista",
    nome: "Certidão Negativa de Débitos Trabalhistas (CNDT / TST)",
    obrigatorio: true,
    status: "pendente",
  },
];

const CERTIDOES_PADRAO_IMOVEL: ItemCertidaoImovel[] = [
  {
    id: "cert-1",
    tipo: "matricula",
    nome: "Certidão de Inteiro Teor da Matrícula com Ônus e Ações Reais",
    orgaoEmissor: "1º Ofício de Registro de Imóveis de Tangará da Serra/MT",
    status: "pendente",
  },
  {
    id: "cert-2",
    tipo: "iptu",
    nome: "Espelho do IPTU & Certidão Negativa de Tributos Imobiliários Municipais",
    orgaoEmissor: "Secretaria de Fazenda · Prefeitura Municipal de Tangará da Serra",
    status: "pendente",
  },
  {
    id: "cert-3",
    tipo: "habite_se",
    nome: "Habite-se / Alvará de Conclusão e Obras Averbado",
    orgaoEmissor: "Secretaria de Obras e Planejamento Urbano de Tangará da Serra",
    status: "pendente",
  },
  {
    id: "cert-4",
    tipo: "condominio",
    nome: "Declaração de Inexistência de Débitos Condominiais (se condomínio)",
    orgaoEmissor: "Administração do Condomínio",
    status: "pendente",
  },
  {
    id: "cert-5",
    tipo: "plantas_projetos",
    nome: "Plantas Arquitetônicas, Estruturais e Instalações (DWG/PDF até 500 MB)",
    orgaoEmissor: "Engenharia & Arquitetura Responsável (CREA/CAU)",
    status: "pendente",
  },
  {
    id: "cert-6",
    tipo: "autorizacao_venda",
    nome: "Contrato de Prestação de Serviços Imobiliários e Autorização com Exclusividade",
    orgaoEmissor: "Guimarães Construtora · CRECI-MT",
    status: "pendente",
  },
  {
    id: "cert-7",
    tipo: "vistoria",
    nome: "Laudo Fotográfico de Vistoria Inicial de Entrada e Inventário de Itens",
    orgaoEmissor: "Departamento de Vistoria Técnica Guimarães Construtora",
    status: "pendente",
  },
];

export function AbaProprietariosDocumentos({
  imovelId,
  codigoImovel,
  dados,
  aoMudar,
}: AbaProprietariosDocumentosProps) {
  // Inicialização com fallback e dados do dossiê
  const dossieExistente = (dados.dossieProprietarios as unknown as DossieImovelUnificado) ?? null;

  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>("");

  useEffect(() => {
    if (!codigoImovel) return;
    const urlTour = `${window.location.origin}/tour/${codigoImovel.toLowerCase()}`;
    QRCode.toDataURL(urlTour, { width: 320, margin: 1 })
      .then((url: string) => setQrCodeDataUrl(url))
      .catch((err: unknown) => console.error("Erro ao gerar QR da placa:", err));
  }, [codigoImovel]);

  const baixarQrCode = () => {
    if (!qrCodeDataUrl) return;
    const link = document.createElement("a");
    link.href = qrCodeDataUrl;
    link.download = `qr-code-placa-${codigoImovel.toLowerCase()}.png`;
    link.click();
  };

  const [proprietario, setProprietario] = useState<DadosProprietarioCompleto>(() => {
    if (dossieExistente?.proprietarios?.[0]) return dossieExistente.proprietarios[0];
    return {
      pessoaId: dados.proprietarioPessoaId,
      nome: "",
      cpfCnpj: "",
      rg: "",
      estadoCivil: "",
      regimeBens: "",
      conjugeNome: "",
      conjugeCpf: "",
      telefone: "",
      whatsapp: "",
      email: "",
      tipoTitularidade: "proprietario_registral",
      participacaoPct: 100,
      documentos: DOCUMENTOS_PADRAO_PROPRIETARIO.map((d, idx) => ({ ...d, id: `doc-p-${idx + 1}` })),
    };
  });

  const [certidoes] = useState<ItemCertidaoImovel[]>(() => {
    if (dossieExistente?.certidoesImovel?.length) return dossieExistente.certidoesImovel;
    return CERTIDOES_PADRAO_IMOVEL.map((c, idx) => ({ ...c, id: `cert-${idx + 1}` }));
  });

  const [matricula, setMatricula] = useState(dossieExistente?.numeroMatricula || "");
  const [cartorio, setCartorio] = useState(dossieExistente?.cartorioRegistro || "");
  const [iptuInscricao, setIptuInscricao] = useState(dossieExistente?.inscricaoMunicipalIptu || "");
  const [dataCaptacao, setDataCaptacao] = useState(dados.dataCaptacaoOriginal || "");
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [modalFicha, setModalFicha] = useState<"venda" | "locacao" | null>(null);

  // Semáforo Geral Calculado
  const docsPendentes = proprietario.documentos.filter((d) => d.obrigatorio && d.status === "pendente").length;
  const certsPendentes = certidoes.filter((c) => c.status === "pendente").length;
  const statusSemaforo =
    docsPendentes === 0 && certsPendentes === 0 ? "verde" : docsPendentes <= 1 ? "amarelo" : "vermelho";

  const salvarDossieUnificado = () => {
    const atualizado: DossieImovelUnificado = {
      proprietarios: [proprietario],
      certidoesImovel: certidoes,
      statusConformidade: "pendente_certidoes",
      numeroMatricula: matricula,
      cartorioRegistro: cartorio,
      inscricaoMunicipalIptu: iptuInscricao,
      ultimaAtualizacaoDossie: new Date().toISOString(),
    };
    aoMudar("dossieProprietarios", atualizado as unknown as Record<string, unknown>);
    aoMudar("dataCaptacaoOriginal", dataCaptacao);
    setMensagemSucesso("Alterações preparadas. Clique em Salvar alterações no editor para persistir.");
    setTimeout(() => setMensagemSucesso(null), 3000);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Banner de Conformidade Jurídica e Resumo */}
      <div
        style={{
          background: statusSemaforo === "verde" ? "#ecfdf5" : statusSemaforo === "amarelo" ? "#fffbeb" : "#fef2f2",
          border: `2px solid ${statusSemaforo === "verde" ? "#10b981" : statusSemaforo === "amarelo" ? "#f59e0b" : "#ef4444"}`,
          borderRadius: "12px",
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {statusSemaforo === "verde" ? (
            <ShieldCheck size={32} color="#059669" />
          ) : (
            <AlertCircle size={32} color={statusSemaforo === "amarelo" ? "#d97706" : "#dc2626"} />
          )}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <strong style={{ fontSize: "16px", color: "#0f172a" }}>
                {statusSemaforo === "verde"
                  ? "Checklist preenchido · exige revisão documental"
                  : statusSemaforo === "amarelo"
                    ? "Dossiê em Análise com Pendências Leves"
                    : "Dossiê com Pendências Críticas de Documentação"}
              </strong>
              <span
                style={{
                  background:
                    statusSemaforo === "verde" ? "#059669" : statusSemaforo === "amarelo" ? "#d97706" : "#dc2626",
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: 800,
                  padding: "3px 8px",
                  borderRadius: "12px",
                  textTransform: "uppercase",
                }}
              >
                Semáforo {statusSemaforo}
              </span>
            </div>
            <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#475569" }}>
              Imóvel {codigoImovel} · {proprietario.documentos.filter((d) => d.status === "anexado").length} de{" "}
              {proprietario.documentos.length} documentos pessoais marcados no cadastro ·{" "}
              {certidoes.filter((c) => c.status === "anexado").length} de {certidoes.length} certidões do imóvel
              regulares.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            onClick={salvarDossieUnificado}
            style={{
              padding: "9px 16px",
              background: "#062b19",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <FileCheck size={16} /> Salvar Dossiê Unificado
          </button>
          {imovelId && (
            <a
              href={`/plataforma/dossies?imovelId=${imovelId}`}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "9px 14px",
                background: "#ffffff",
                color: "#062b19",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                fontWeight: 600,
                fontSize: "13px",
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <ExternalLink size={15} /> Abrir na Central de Dossiês
            </a>
          )}
        </div>
      </div>

      {/* Bloco Oficial de Fichas de Captação & Autorizações da Guimarães Construtora */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "14px",
          padding: "16px 20px",
          background: "#f8fafc",
          border: "1px solid #cbd5e1",
          borderRadius: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "10px",
              background: "#047857",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
            }}
          >
            <FileText size={24} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
              📄 Fichas Oficiais de Captação & Autorizações (Guimarães Construtora)
            </h3>
            <p style={{ margin: "2px 0 0 0", fontSize: "13px", color: "#64748b" }}>
              Emita e imprima em folha A4 a <strong>Ficha de Captação</strong> e o{" "}
              <strong>Termo de Autorização com Exclusividade (CRECI-MT J 6949 / LGPD 180 dias)</strong>.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setModalFicha("venda")}
            style={{
              padding: "10px 18px",
              background: "#047857",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 2px 4px rgba(4, 120, 87, 0.2)",
            }}
          >
            <FileText size={16} /> Ficha & Autorização para VENDA
          </button>
          <button
            type="button"
            onClick={() => setModalFicha("locacao")}
            style={{
              padding: "10px 18px",
              background: "#0284c7",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 2px 4px rgba(2, 132, 199, 0.2)",
            }}
          >
            <FileText size={16} /> Ficha & Autorização para LOCAÇÃO
          </button>
        </div>
      </div>

      {mensagemSucesso && (
        <div
          style={{
            padding: "10px 16px",
            background: "#ecfdf5",
            color: "#065f46",
            borderRadius: "8px",
            fontWeight: 600,
            fontSize: "13px",
          }}
        >
          ✔ {mensagemSucesso}
        </div>
      )}

      {/* Grid de Blocos: Proprietários à Esquerda, Certidões do Imóvel à Direita */}
      <div
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: "20px" }}
      >
        {/* BLOCO 1: Proprietários e Vínculo Registral */}
        <section
          className="painel-bloco"
          style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: "14px" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid #e2e8f0",
              paddingBottom: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Users size={20} color="#059669" />
              <h2 style={{ fontSize: "16px", margin: 0, color: "#0f172a" }}>Proprietários & Titularidade</h2>
            </div>
            <span
              style={{
                fontSize: "12px",
                background: "#f1f5f9",
                padding: "3px 8px",
                borderRadius: "6px",
                fontWeight: 600,
              }}
            >
              100% da titularidade
            </span>
          </div>

          <div
            style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
          >
            <BuscaPessoa
              nome="proprietarioPessoaId"
              rotulo="Pessoa Vinculada no CRM Cliente 360"
              valor={proprietario.pessoaId ?? dados.proprietarioPessoaId ?? ""}
              aoMudar={(id) => {
                setProprietario((prev) => ({ ...prev, pessoaId: id || undefined }));
                aoMudar("proprietarioPessoaId", id || undefined);
              }}
            />
            {proprietario.pessoaId && (
              <div style={{ marginTop: "8px" }}>
                <a
                  href={`/plataforma/clientes?pessoa=${proprietario.pessoaId}&secao=anexos`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    fontSize: "12px",
                    color: "#059669",
                    fontWeight: 600,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <ExternalLink size={13} /> Abrir Ficha 360 e Documentos desta Pessoa
                </a>
              </div>
            )}
          </div>

          {/* Dados do Proprietário */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
              gap: "10px",
            }}
          >
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="prop-nome">
                Nome Completo do Proprietário
              </label>
              <input
                id="prop-nome"
                value={proprietario.nome}
                onChange={(e) => setProprietario({ ...proprietario, nome: e.target.value })}
                placeholder="Nome completo"
              />
            </div>
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="prop-cpf">
                CPF / CNPJ
              </label>
              <input
                id="prop-cpf"
                value={proprietario.cpfCnpj}
                onChange={(e) => setProprietario({ ...proprietario, cpfCnpj: e.target.value })}
                placeholder="000.000.000-00"
              />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
              gap: "10px",
            }}
          >
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="prop-rg">
                RG / Órgão
              </label>
              <input
                id="prop-rg"
                value={proprietario.rg ?? ""}
                onChange={(e) => setProprietario({ ...proprietario, rg: e.target.value })}
                placeholder="RG e órgão"
              />
            </div>
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="prop-estado-civil">
                Estado Civil
              </label>
              <select
                id="prop-estado-civil"
                value={proprietario.estadoCivil ?? "casado"}
                onChange={(e) => setProprietario({ ...proprietario, estadoCivil: e.target.value })}
              >
                <option value="solteiro">Solteiro(a)</option>
                <option value="casado">Casado(a)</option>
                <option value="uniao_estavel">União Estável</option>
                <option value="divorciado">Divorciado(a)</option>
                <option value="viuvo">Viúvo(a)</option>
              </select>
            </div>
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="prop-regime-bens">
                Regime de Bens
              </label>
              <input
                id="prop-regime-bens"
                value={proprietario.regimeBens ?? ""}
                onChange={(e) => setProprietario({ ...proprietario, regimeBens: e.target.value })}
                placeholder="Ex: Comunhão Parcial"
              />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
              gap: "10px",
            }}
          >
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="prop-conjuge-nome">
                Nome do Cônjuge
              </label>
              <input
                id="prop-conjuge-nome"
                value={proprietario.conjugeNome ?? ""}
                onChange={(e) => setProprietario({ ...proprietario, conjugeNome: e.target.value })}
                placeholder="Nome do cônjuge"
              />
            </div>
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="prop-conjuge-cpf">
                CPF do Cônjuge
              </label>
              <input
                id="prop-conjuge-cpf"
                value={proprietario.conjugeCpf ?? ""}
                onChange={(e) => setProprietario({ ...proprietario, conjugeCpf: e.target.value })}
                placeholder="CPF do cônjuge"
              />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
              gap: "10px",
            }}
          >
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="prop-whatsapp">
                WhatsApp
              </label>
              <input
                id="prop-whatsapp"
                value={proprietario.whatsapp ?? ""}
                onChange={(e) => setProprietario({ ...proprietario, whatsapp: e.target.value })}
                placeholder="(65) 99999-0000"
              />
            </div>
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="prop-titularidade">
                Titularidade
              </label>
              <select
                id="prop-titularidade"
                value={proprietario.tipoTitularidade}
                onChange={(e) => setProprietario({ ...proprietario, tipoTitularidade: e.target.value as never })}
              >
                <option value="proprietario_registral">Proprietário Registral</option>
                <option value="promitente_vendedor">Promitente Vendedor</option>
                <option value="inventariante">Inventariante / Espólio</option>
                <option value="procurador">Procurador com Poderes</option>
              </select>
            </div>
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="prop-data-captacao">
                Captação Original
              </label>
              <input
                id="prop-data-captacao"
                type="date"
                value={dataCaptacao}
                onChange={(e) => {
                  setDataCaptacao(e.target.value);
                  aoMudar("dataCaptacaoOriginal", e.target.value);
                }}
              />
            </div>
          </div>

          {/* Checklist de Documentos Pessoais */}
          <div style={{ marginTop: "10px" }}>
            <div
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}
            >
              <h3 style={{ fontSize: "14px", margin: 0, fontWeight: 700, color: "#1e293b" }}>
                Documentação Pessoal dos Proprietários
              </h3>
              <span style={{ fontSize: "11px", color: "#64748b" }}>Clique no status para alternar</span>
            </div>
            <ul
              style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "6px" }}
            >
              {proprietario.documentos.map((doc) => (
                <li
                  key={doc.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 12px",
                    background: doc.status === "anexado" ? "#f0fdf4" : "#fef2f2",
                    border: `1px solid ${doc.status === "anexado" ? "#bbf7d0" : "#fecaca"}`,
                    borderRadius: "8px",
                    gap: "8px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                    <FileText size={16} color={doc.status === "anexado" ? "#16a34a" : "#dc2626"} />
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#1e293b",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {doc.nome}
                      </div>
                      {doc.arquivoNome && (
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          📎 {doc.arquivoNome} {doc.atualizadoEm ? `· ${doc.atualizadoEm}` : ""}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled
                    title="Confira os arquivos no módulo Documentos"
                    style={{
                      background: doc.status === "anexado" ? "#15803d" : "#dc2626",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {doc.status === "anexado" ? "Marcado no cadastro" : "⚠ Falta"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* BLOCO 2: Certidões e Arquivos do Imóvel */}
        <section
          className="painel-bloco"
          style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: "14px" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid #e2e8f0",
              paddingBottom: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Archive size={20} color="#059669" />
              <h2 style={{ fontSize: "16px", margin: 0, color: "#0f172a" }}>Arquivos & Certidões do Imóvel</h2>
            </div>
            <span style={{ fontSize: "12px", color: "#64748b" }}>Suporta DWG/PDF até 500 MB</span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
              gap: "10px",
            }}
          >
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="imovel-matricula">
                Nº da Matrícula Registral
              </label>
              <input
                id="imovel-matricula"
                value={matricula}
                onChange={(e) => setMatricula(e.target.value)}
                placeholder="Ex: Matrícula 45.892"
              />
            </div>
            <div className="campo">
              <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="imovel-iptu">
                Inscrição Municipal do IPTU
              </label>
              <input
                id="imovel-iptu"
                value={iptuInscricao}
                onChange={(e) => setIptuInscricao(e.target.value)}
                placeholder="Ex: 01.02.045.0120.001"
              />
            </div>
          </div>

          <div className="campo">
            <label style={{ fontSize: "12px", fontWeight: 600 }} htmlFor="imovel-cartorio">
              Cartório de Registro de Imóveis Competente
            </label>
            <input
              id="imovel-cartorio"
              value={cartorio}
              onChange={(e) => setCartorio(e.target.value)}
              placeholder="1º Ofício de Registro de Imóveis de Tangará da Serra/MT"
            />
          </div>

          {/* Lista de Certidões do Imóvel */}
          <div style={{ marginTop: "4px" }}>
            <h3 style={{ fontSize: "14px", margin: "0 0 8px 0", fontWeight: 700, color: "#1e293b" }}>
              Checklist de Certidões e Arquivos de Engenharia
            </h3>
            <ul
              style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "6px" }}
            >
              {certidoes.map((cert) => (
                <li
                  key={cert.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 12px",
                    background: cert.status === "anexado" ? "#f0fdf4" : "#fef2f2",
                    border: `1px solid ${cert.status === "anexado" ? "#bbf7d0" : "#fecaca"}`,
                    borderRadius: "8px",
                    gap: "8px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                    <FileCheck size={16} color={cert.status === "anexado" ? "#16a34a" : "#dc2626"} />
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#1e293b",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {cert.nome}
                      </div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                        {cert.orgaoEmissor} {cert.arquivoNome ? `· 📎 ${cert.arquivoNome}` : ""}{" "}
                        {cert.tamanhoMb ? `(${cert.tamanhoMb} MB)` : ""}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled
                    title="Confira os arquivos no módulo Documentos"
                    style={{
                      background: cert.status === "anexado" ? "#15803d" : "#dc2626",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {cert.status === "anexado" ? "✔ Regular" : "⚠ Pendente"}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Área de Upload em Lote de Documentos e Arquivos Grandes */}
          <div
            style={{
              marginTop: "8px",
              padding: "16px",
              border: "2px dashed #cbd5e1",
              borderRadius: "10px",
              textAlign: "center",
              background: "#f8fafc",
            }}
          >
            <FileUp size={24} color="#059669" style={{ margin: "0 auto 6px auto", display: "block" }} />
            <div style={{ fontSize: "13px", fontWeight: 700, color: "#1e293b" }}>
              Upload de Documentos do Imóvel & Projetos de Engenharia
            </div>
            <p style={{ fontSize: "11px", color: "#64748b", margin: "4px 0 10px 0" }}>
              Envie os arquivos no módulo Documentos. Este checklist não armazena anexos nem comprova validade
              documental.
            </p>
            <div
              style={{
                display: "inline-block",
                padding: "6px 14px",
                background: "#062b19",
                color: "#ffffff",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <a href="/plataforma/documentos" style={{ color: "inherit" }}>
                Abrir Documentos para enviar e conferir arquivos
              </a>
            </div>
          </div>
        </section>
      </div>

      {/* SEGUNDA LINHA: PLACA COM QR CODE OFICIAL (ÁUDIO EDUARDO) E HISTÓRICO DO IMÓVEL */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
          gap: "20px",
          marginTop: "20px",
        }}
      >
        {/* BLOCO 3: PLACA COM QR CODE PARA VITRINE E FACHADA */}
        <section
          className="painel-bloco"
          style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: "14px" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid #e2e8f0",
              paddingBottom: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <QrCode size={20} color="#E0531A" />
              <h2 style={{ fontSize: "16px", margin: 0, color: "#0f172a" }}>Placa com QR Code (Fachada & Vitrine)</h2>
            </div>
            <span
              style={{
                fontSize: "11px",
                background: "#FFF7ED",
                color: "#0369a1",
                padding: "3px 8px",
                borderRadius: "6px",
                fontWeight: 700,
              }}
            >
              Ideia do Eduardo · Tour no Celular
            </span>
          </div>

          <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
            Quem passa em frente ao imóvel, mesmo à noite, aponta a câmera do celular para este QR code e vê a casa por
            dentro imediatamente pelo site.
          </p>

          {/* Cartaz da Placa Visual Guimarães Construtora */}
          <div
            id="placa-fachada"
            style={{
              width: "100%",
              maxWidth: "380px",
              margin: "0 auto",
              borderRadius: "12px",
              overflow: "hidden",
              border: "2px solid #E0531A",
              boxShadow: "0 6px 18px rgba(0,0,0,0.08)",
              background: "#ffffff",
            }}
          >
            <div
              style={{
                background: "#E0531A",
                padding: "12px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <img
                src="/marcas/guimaraes/logo-branco.png"
                alt="Guimarães Construtora"
                style={{ height: "26px", width: "auto" }}
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = "none";
                }}
              />
              <strong style={{ color: "#ffffff", fontSize: "24px", fontWeight: 800, letterSpacing: "1px" }}>
                {dados.finalidades?.includes("aluguel") && !dados.finalidades?.includes("venda") ? "ALUGA" : "VENDE"}
              </strong>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "130px 1fr",
                gap: "14px",
                padding: "16px 18px",
                alignItems: "center",
              }}
            >
              {qrCodeDataUrl ? (
                <img
                  src={qrCodeDataUrl}
                  alt={`QR Code ${codigoImovel}`}
                  style={{ width: "130px", height: "130px", display: "block" }}
                />
              ) : (
                <div
                  style={{
                    width: "130px",
                    height: "130px",
                    background: "#f1f5f9",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <QrCode size={40} color="#94a3b8" />
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <strong style={{ fontSize: "18px", color: "#0f172a", lineHeight: 1.2 }}>Veja por dentro</strong>
                <span style={{ fontSize: "12px", color: "#64748b" }}>Aponte a câmera do celular</span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>
                  (65) 3325-1310
                </div>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "#0369a1" }}>
                  CÓD. {codigoImovel.toUpperCase()}
                </div>
              </div>
            </div>
          </div>

          {/* Ações da Placa */}
          <div style={{ display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap", marginTop: "4px" }}>
            <button
              type="button"
              onClick={baixarQrCode}
              style={{
                padding: "8px 14px",
                background: "#ffffff",
                color: "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Download size={15} /> Baixar QR Code (PNG)
            </button>
            <a
              href={`/tour/${codigoImovel.toLowerCase()}`}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "8px 14px",
                background: "#f8fafc",
                color: "#0369a1",
                border: "1px solid #FED7AA",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                textDecoration: "none",
              }}
            >
              <Smartphone size={15} /> Testar Tour no Celular
            </a>
          </div>
        </section>

        {/* BLOCO 4: HISTÓRICO DO IMÓVEL */}
        <section
          className="painel-bloco"
          style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: "14px" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid #e2e8f0",
              paddingBottom: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Clock size={20} color="#059669" />
              <h2 style={{ fontSize: "16px", margin: 0, color: "#0f172a" }}>Etapas de acompanhamento do imóvel</h2>
            </div>
            <span
              style={{
                fontSize: "11px",
                background: "#f1f5f9",
                padding: "3px 8px",
                borderRadius: "6px",
                fontWeight: 600,
              }}
            >
              Etapas previstas
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              paddingLeft: "12px",
              borderLeft: "2px solid #e2e8f0",
              margin: "6px 0 0 10px",
            }}
          >
            <div>
              <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>
                {dados.dataCaptacaoOriginal || "Data da captação"}
              </div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#0f172a" }}>
                Conferir a data de captação e os dados cadastrados
              </div>
              <div style={{ fontSize: "11px", color: "#64748b" }}>
                Corretor: {dados.corretorId || "Equipe Guimarães"} · Conferir localização das chaves
              </div>
            </div>

            <div>
              <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Publicação</div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#0f172a" }}>
                Conferir publicação no site e sincronização com portais
              </div>
              <div style={{ fontSize: "11px", color: "#64748b" }}>
                Esta etapa não comprova publicação nem sincronização.
              </div>
            </div>

            <div>
              <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Placa com QR Code</div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#0f172a" }}>
                Prévia de QR Code para o tour público; conferir antes de distribuir
              </div>
              <div style={{ fontSize: "11px", color: "#64748b" }}>Rota direta: /tour/{codigoImovel.toLowerCase()}</div>
            </div>

            <div>
              <div style={{ fontSize: "11px", color: "#b45309", fontWeight: 700 }}>Acompanhamento Contínuo</div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#92400e" }}>
                Monitoramento do tempo na carteira e alerta de 6 meses
              </div>
              <div style={{ fontSize: "11px", color: "#92400e" }}>
                Completando 180 dias, o sistema alerta para reavaliação de preço com o proprietário
              </div>
            </div>
          </div>
        </section>
      </div>

      {modalFicha && (
        <ModalFichaOficialAutorizacao
          tipo={modalFicha}
          dadosImovel={dados}
          codigoImovel={codigoImovel}
          proprietarioPrincipal={proprietario}
          aoFechar={() => setModalFicha(null)}
        />
      )}
    </div>
  );
}
