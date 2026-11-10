import {
  Building2,
  CheckCircle2,
  FileCheck,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Landmark,
  MessageSquare,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

type AbaRequisito = "portais" | "whatsapp" | "fiscal" | "financeiro" | "assinatura" | "credito" | "imobiliarias_tga";

export function GuiaRequisitosIntegracoes() {
  const [abaAtiva, setAbaAtiva] = useState<AbaRequisito>("portais");

  return (
    <section
      className="grupo-cartao"
      style={{
        border: "1px solid #cbd5e1",
        borderRadius: "14px",
        padding: "clamp(0.75rem, 4vw, 1.5rem)",
        overflowWrap: "anywhere",
        marginBottom: "1.5rem",
        background: "#ffffff",
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
      }}
      aria-label="Guia de Requisitos para Ativação Completa"
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <KeyRound size={22} style={{ color: "#0284c7" }} />
            <h2 style={{ fontSize: "1.25rem", fontWeight: 700, margin: 0, color: "#0f172a" }}>
              Requisitos e Ativação de Conexões Externas
            </h2>
          </div>
          <p style={{ margin: "0.3rem 0 0", fontSize: "0.88rem", color: "#64748b" }}>
            Consulte exatamente o que sua empresa, as imobiliárias parceiras e os provedores externos precisam fornecer
            para habilitar cada integração.
          </p>
        </div>
        <span
          style={{
            background: "#eff6ff",
            color: "#1d4ed8",
            border: "1px solid #bfdbfe",
            padding: "4px 10px",
            borderRadius: "6px",
            fontSize: "0.78rem",
            fontWeight: 600,
          }}
        >
          Checklist de implantação
        </span>
      </div>

      {/* Menu de Abas */}
      <div
        style={{
          display: "flex",
          gap: "0.4rem",
          overflowX: "auto",
          borderBottom: "1px solid #e2e8f0",
          paddingBottom: "0.5rem",
          marginBottom: "1.25rem",
        }}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("portais")}
          style={{
            padding: "0.5rem 0.8rem",
            borderRadius: "6px",
            fontSize: "0.82rem",
            fontWeight: 600,
            cursor: "pointer",
            border: "none",
            background: abaAtiva === "portais" ? "#0284c7" : "#f1f5f9",
            color: abaAtiva === "portais" ? "#ffffff" : "#475569",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
          }}
        >
          <Building2 size={15} /> Portais Imobiliários
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("whatsapp")}
          style={{
            padding: "0.5rem 0.8rem",
            borderRadius: "6px",
            fontSize: "0.82rem",
            fontWeight: 600,
            cursor: "pointer",
            border: "none",
            background: abaAtiva === "whatsapp" ? "#0284c7" : "#f1f5f9",
            color: abaAtiva === "whatsapp" ? "#ffffff" : "#475569",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
          }}
        >
          <Smartphone size={15} /> WhatsApp & Meta Leads
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("fiscal")}
          style={{
            padding: "0.5rem 0.8rem",
            borderRadius: "6px",
            fontSize: "0.82rem",
            fontWeight: 600,
            cursor: "pointer",
            border: "none",
            background: abaAtiva === "fiscal" ? "#0284c7" : "#f1f5f9",
            color: abaAtiva === "fiscal" ? "#ffffff" : "#475569",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
          }}
        >
          <FileText size={15} /> Fiscal (NFS-e & NF-e)
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("financeiro")}
          style={{
            padding: "0.5rem 0.8rem",
            borderRadius: "6px",
            fontSize: "0.82rem",
            fontWeight: 600,
            cursor: "pointer",
            border: "none",
            background: abaAtiva === "financeiro" ? "#0284c7" : "#f1f5f9",
            color: abaAtiva === "financeiro" ? "#ffffff" : "#475569",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
          }}
        >
          <Landmark size={15} /> Pix & Cobrança Bancária
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("assinatura")}
          style={{
            padding: "0.5rem 0.8rem",
            borderRadius: "6px",
            fontSize: "0.82rem",
            fontWeight: 600,
            cursor: "pointer",
            border: "none",
            background: abaAtiva === "assinatura" ? "#0284c7" : "#f1f5f9",
            color: abaAtiva === "assinatura" ? "#ffffff" : "#475569",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
          }}
        >
          <FileCheck size={15} /> Assinatura Digital
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("credito")}
          style={{
            padding: "0.5rem 0.8rem",
            borderRadius: "6px",
            fontSize: "0.82rem",
            fontWeight: 600,
            cursor: "pointer",
            border: "none",
            background: abaAtiva === "credito" ? "#0284c7" : "#f1f5f9",
            color: abaAtiva === "credito" ? "#ffffff" : "#475569",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
          }}
        >
          <Sparkles size={15} /> Crédito Imobiliário
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("imobiliarias_tga")}
          style={{
            padding: "0.5rem 0.8rem",
            borderRadius: "6px",
            fontSize: "0.82rem",
            fontWeight: 600,
            cursor: "pointer",
            border: "none",
            background: abaAtiva === "imobiliarias_tga" ? "#0284c7" : "#f1f5f9",
            color: abaAtiva === "imobiliarias_tga" ? "#ffffff" : "#475569",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
          }}
        >
          <FileSpreadsheet size={15} /> 19 Imobiliárias de TGA
        </button>
      </div>

      {/* Conteúdo da Aba: Portais Imobiliários */}
      {abaAtiva === "portais" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1rem" }}>
          <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <h3
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1rem",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <CheckCircle2 size={16} color="#16a34a" /> 1. VRSync (ZAP Imóveis, Viva Real e OLX)
            </h3>
            <p style={{ margin: "0 0 0.6rem", fontSize: "0.85rem", color: "#475569" }}>
              <strong>O que a plataforma já faz:</strong> O CasaNova já gera o feed XML oficial compatível com a
              especificação VRSync (fotos de alta resolução, endereço georreferenciado, metragem, tipologias e valores).
            </p>
            <div style={{ background: "#ffffff", padding: "0.8rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
              <strong style={{ fontSize: "0.82rem", color: "#0f172a" }}>
                O que a imobiliária precisa providenciar:
              </strong>
              <ul style={{ margin: "0.4rem 0 0 1.2rem", padding: 0, fontSize: "0.82rem", color: "#334155" }}>
                <li>Contrato comercial ativo junto ao Grupo OLX (ZAP / Viva Real).</li>
                <li>
                  Obter o <em>Código de Cliente / ID do Anunciante</em> no portal.
                </li>
                <li>
                  Usar a URL do feed exibida em <Link to="/plataforma/importar">Importação de imóveis</Link>.
                  Compartilhe o link completo somente com o portal autorizado.
                </li>
                <li>Habilitar o agendamento de leitura (o portal lê até 2x ao dia).</li>
                <li>Cadastrar a URL de webhook para retorno de leads gerados diretamente no CRM.</li>
              </ul>
            </div>
          </div>

          <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <h3
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1rem",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <CheckCircle2 size={16} color="#16a34a" /> 2. Imovelweb / OpenNavent
            </h3>
            <p style={{ margin: "0 0 0.6rem", fontSize: "0.85rem", color: "#475569" }}>
              <strong>O que a plataforma já faz:</strong> Estrutura de exportação compatível com o padrão
              OpenNavent/Imovelweb.
            </p>
            <div style={{ background: "#ffffff", padding: "0.8rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
              <strong style={{ fontSize: "0.82rem", color: "#0f172a" }}>
                O que a imobiliária precisa providenciar:
              </strong>
              <ul style={{ margin: "0.4rem 0 0 1.2rem", padding: 0, fontSize: "0.82rem", color: "#334155" }}>
                <li>Plano ativo de anúncios contratado com o Imovelweb.</li>
                <li>Informar a URL do feed OpenNavent no painel da integradora.</li>
                <li>Cadastrar e-mail de recebimento de leads da imobiliária para importação automática.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba: WhatsApp & Meta Leads */}
      {abaAtiva === "whatsapp" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1rem" }}>
          <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <h3
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1rem",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <MessageSquare size={16} color="#0284c7" /> WhatsApp Cloud API Oficial (Meta)
            </h3>
            <p style={{ margin: "0 0 0.6rem", fontSize: "0.85rem", color: "#475569" }}>
              <strong>O que a plataforma já faz:</strong> Motor de comunicação, disparo de notificações com templates
              aprovados, retorno de mensagens com roteamento humano e confirmação de entrega via webhook.
            </p>
            <div style={{ background: "#ffffff", padding: "0.8rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
              <strong style={{ fontSize: "0.82rem", color: "#0f172a" }}>Requisitos necessários da empresa:</strong>
              <ol style={{ margin: "0.4rem 0 0 1.2rem", padding: 0, fontSize: "0.82rem", color: "#334155" }}>
                <li>
                  <strong>Meta Business Manager Verificado:</strong> Envio de CNPJ, Contrato Social e Comprovante de
                  Endereço no Gerenciador de Negócios da Meta.
                </li>
                <li>
                  <strong>Conta WhatsApp Business (WABA):</strong> Criada dentro do Gerenciador de Negócios oficial.
                </li>
                <li>
                  <strong>Número Telefônico Exclusivo:</strong> Número fixo ou móvel que <em>não</em> esteja ativo no
                  aplicativo WhatsApp comum ou WhatsApp Business de celular (será autenticado via chamada ou SMS).
                </li>
                <li>
                  <strong>Parâmetros gerados no portal Meta for Developers:</strong>
                  <ul style={{ marginTop: "0.3rem" }}>
                    <li>
                      <code>Phone Number ID</code> (Identificador do Número).
                    </li>
                    <li>
                      <code>WABA ID</code> (Identificador da Conta do WhatsApp Business).
                    </li>
                    <li>
                      <code>System User Permanent Token</code> (Token de Sistema permanente com permissões{" "}
                      <em>whatsapp_business_messaging</em>).
                    </li>
                    <li>
                      <code>Webhook Verify Token</code> para sincronização de mensagens recebidas.
                    </li>
                  </ul>
                </li>
              </ol>
            </div>
          </div>

          <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <h3
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1rem",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Smartphone size={16} color="#0284c7" /> Meta Lead Ads (Instagram e Facebook)
            </h3>
            <p style={{ margin: "0 0 0.6rem", fontSize: "0.85rem", color: "#475569" }}>
              <strong>Requisitos:</strong> Página comercial do Facebook conectada ao perfil do Instagram da imobiliária;
              permissão <code>leads_retrieval</code> atribuída ao aplicativo; e inscrição do webhook para envio
              instantâneo do lead no momento do clique.
            </p>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba: Fiscal */}
      {abaAtiva === "fiscal" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1rem" }}>
          <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <h3
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1rem",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <FileText size={16} color="#ea580c" /> 1. NFS-e Nacional (ADN) / Prefeitura de Tangará da Serra
            </h3>
            <p style={{ margin: "0 0 0.6rem", fontSize: "0.85rem", color: "#475569" }}>
              <strong>Capacidade:</strong> Emissão automatizada de notas fiscais de serviço para comissões de
              corretagem, administração de locação e serviços de engenharia/construção.
            </p>
            <div style={{ background: "#ffffff", padding: "0.8rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
              <strong style={{ fontSize: "0.82rem", color: "#0f172a" }}>
                Requisitos fiscais da imobiliária/construtora:
              </strong>
              <ul style={{ margin: "0.4rem 0 0 1.2rem", padding: 0, fontSize: "0.82rem", color: "#334155" }}>
                <li>
                  <strong>Certificado Digital ICP-Brasil A1 (.pfx ou .p12):</strong> Emitido para o CNPJ da empresa com
                  senha de acesso.
                </li>
                <li>
                  <strong>Inscrição Municipal Ativa:</strong> Cadastrada na Prefeitura de Tangará da Serra - MT.
                </li>
                <li>
                  <strong>Credenciamento no Portal Nacional da NFS-e (ADN):</strong> Ou credenciais de acesso ao web
                  service tributário do município.
                </li>
                <li>
                  <strong>Parâmetros Tributários:</strong> Código de tributação municipal (ex.: 10.05 para corretagem
                  imobiliária, 07.02 para obras), regime tributário (Simples Nacional ou Lucro Presumido) e alíquota de
                  ISSQN aplicável.
                </li>
              </ul>
            </div>
          </div>

          <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <h3
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1rem",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <FileCheck size={16} color="#ea580c" /> 2. NF-e e Distribuição DFe (SEFAZ-MT)
            </h3>
            <p style={{ margin: "0 0 0.6rem", fontSize: "0.85rem", color: "#475569" }}>
              <strong>Capacidade:</strong> Consulta e captura automática de todas as notas fiscais de mercadorias e
              materiais emitidas por fornecedores contra o CNPJ da construtora.
            </p>
            <div style={{ background: "#ffffff", padding: "0.8rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
              <strong style={{ fontSize: "0.82rem", color: "#0f172a" }}>Requisitos:</strong> Certificado A1 corporativo
              configurado no cofre seguro e Inscrição Estadual (IE) ativa junto à SEFAZ de Mato Grosso com habilitação
              para consulta DFe.
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba: Financeiro */}
      {abaAtiva === "financeiro" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1rem" }}>
          <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <h3
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1rem",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Landmark size={16} color="#16a34a" /> Pix e Boletos Bancários (Sicredi, Sicoob, Banco do Brasil, Efí
              Bank)
            </h3>
            <p style={{ margin: "0 0 0.6rem", fontSize: "0.85rem", color: "#475569" }}>
              <strong>Capacidade:</strong> Geração de QR Code Pix dinâmico, boletos híbridos e baixa automática e em
              tempo real de parcelas de terrenos, aluguéis e medições de obra.
            </p>
            <div style={{ background: "#ffffff", padding: "0.8rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
              <strong style={{ fontSize: "0.82rem", color: "#0f172a" }}>
                Requisitos da conta bancária empresarial:
              </strong>
              <ul style={{ margin: "0.4rem 0 0 1.2rem", padding: 0, fontSize: "0.82rem", color: "#334155" }}>
                <li>
                  Conta corrente PJ ativa na instituição bancária escolhida (ex.: Sicredi ou Sicoob de Tangará da Serra,
                  ou Banco do Brasil, ou Efí).
                </li>
                <li>Contrato de Cobrança API Pix habilitado junto ao gerente da conta ou pelo internet banking.</li>
                <li>
                  Obtenção das credenciais de desenvolvedor do banco:
                  <ul>
                    <li>
                      <code>Client ID</code> e <code>Client Secret</code>.
                    </li>
                    <li>
                      Certificado de segurança mTLS (arquivos <code>.pem</code> ou <code>.p12</code> de chave privada e
                      certificado público).
                    </li>
                    <li>Chave Pix associada à conta bancária.</li>
                  </ul>
                </li>
                <li>
                  Configuração da URL de Webhook no portal do banco para notificação instantânea de liquidação
                  financeira.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba: Assinatura Digital */}
      {abaAtiva === "assinatura" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1rem" }}>
          <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <h3
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1rem",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <FileCheck size={16} color="#9333ea" /> Clicksign ou ZapSign (Assinatura Eletrônica de Contratos)
            </h3>
            <p style={{ margin: "0 0 0.6rem", fontSize: "0.85rem", color: "#475569" }}>
              <strong>Capacidade:</strong> Envio automático de contratos de locação, compromissos de compra e venda de
              lotes/imóveis e termos de vistoria para assinatura digital com validade jurídica (MP 2.200-2/2001).
            </p>
            <div style={{ background: "#ffffff", padding: "0.8rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
              <strong style={{ fontSize: "0.82rem", color: "#0f172a" }}>
                O que a imobiliária precisa providenciar:
              </strong>
              <ul style={{ margin: "0.4rem 0 0 1.2rem", padding: 0, fontSize: "0.82rem", color: "#334155" }}>
                <li>Plano corporativo contratado na plataforma Clicksign ou ZapSign.</li>
                <li>Gerar a Chave de API (Access Token) nas configurações da conta da integradora.</li>
                <li>
                  Cadastrar o webhook do CasaNova para receber o retorno dos signatários (visualizou, assinou, recusou)
                  e arquivar o documento com o carimbo de tempo.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba: Crédito */}
      {abaAtiva === "credito" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1rem" }}>
          <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <h3
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1rem",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Sparkles size={16} color="#0284c7" /> Correspondente Bancário Caixa Aqui & Birôs de Crédito
            </h3>
            <p style={{ margin: "0 0 0.6rem", fontSize: "0.85rem", color: "#475569" }}>
              <strong>Capacidade:</strong> Simulação multi-bancos (Caixa, BB, Itaú, Bradesco, Santander), validação de
              comprometimento de renda máxima (30%) e montagem de pasta de financiamento imobiliário (SBPE e Minha Casa
              Minha Vida).
            </p>
            <div style={{ background: "#ffffff", padding: "0.8rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}>
              <strong style={{ fontSize: "0.82rem", color: "#0f172a" }}>Requisitos:</strong>
              <ul style={{ margin: "0.4rem 0 0 1.2rem", padding: 0, fontSize: "0.82rem", color: "#334155" }}>
                <li>
                  Credenciamento ativo como Correspondente Caixa Aqui ou convênio com agência bancária de Tangará da
                  Serra.
                </li>
                <li>
                  Termo de Consentimento de Tratamento de Dados e Consulta Cadastral (LGPD) assinado pelo proponente
                  antes da verificação cadastral.
                </li>
                <li>
                  Contrato corporativo com birô de crédito (Serasa Experian / Boa Vista SCPC) caso deseje checagem
                  automática de pendências financeiras.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba: 19 Imobiliárias de TGA */}
      {abaAtiva === "imobiliarias_tga" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.8rem" }}>
          <div style={{ background: "#f8fafc", padding: "0.9rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <h3 style={{ margin: "0 0 0.4rem", fontSize: "0.95rem", color: "#0f172a" }}>
              Mapeamento Territorial das 19 Imobiliárias de Tangará da Serra - MT
            </h3>
            <p style={{ margin: 0, fontSize: "0.82rem", color: "#475569" }}>
              O guia reúne 19 fontes mapeadas em Tangará da Serra. Consulte o Radar Imobiliário para conferir a situação
              atual de cada fonte, as últimas coletas e a cobertura dos dados territoriais.
            </p>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f1f5f9", color: "#334155", borderBottom: "2px solid #cbd5e1" }}>
                  <th style={{ padding: "0.6rem" }}>Imobiliária</th>
                  <th style={{ padding: "0.6rem" }}>Domínio / Origem</th>
                  <th style={{ padding: "0.6rem" }}>Situação no levantamento</th>
                  <th style={{ padding: "0.6rem" }}>Ação / Requisito Necessário</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Aí Achei Imóveis</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>aiacheiimoveis.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Pompeu Imobiliária</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>pompeuimobiliaria.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0", background: "#f0fdf4" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Remax Tga Imóveis</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>remax.com.br / Acervo VivaReal</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa (36 ofertas)</td>
                  <td style={{ padding: "0.5rem", color: "#166534" }}>
                    Carteira ativa de 36 imóveis coletada com bairros (Tarumã, Buritis, Floriza, etc.), tipologias,
                    áreas e valores oficiais.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Realize Imobiliária</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>realizeimobiliariatga.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>KCF Imobiliária</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>kcfimobiliaria.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0", background: "#f0fdf4" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Grupo Moradda</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>gogrupomoradda.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>
                    ✓ Coleta Ativa (6 empreendimentos)
                  </td>
                  <td style={{ padding: "0.5rem", color: "#166534" }}>
                    Empreendimentos de alto padrão (Parque das Mansões, Jardim Tangará, Jardim Acácia e Obras
                    Corporativas) integrados com tipologias e dados territoriais.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Mais Imóveis</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>maisimoveismt.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Diego Rocha Imóveis</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>diegorochaimoveis.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Golin Imobiliária</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>golinimobiliaria.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Denilson Imobiliária</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>denilsonimobiliaria.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Consorte Imobiliária</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>consorteimobiliaria.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>FV Imóveis</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>fvimoveistga.com</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0", background: "#f0fdf4" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Bem Mais Imobiliária</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>bemmaisimobiliaria.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa (4 ofertas)</td>
                  <td style={{ padding: "0.5rem", color: "#166534" }}>
                    Carteira homologada (CRECI J 6054) com residências, terrenos e locações integradas no radar
                    regional.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0", background: "#f0fdf4" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Vilar Imobiliária</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>vilarimoveis.com (Tecimob)</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa (3 ofertas)</td>
                  <td style={{ padding: "0.5rem", color: "#166534" }}>
                    Lotes e loteamentos 'Do lote ao pronto' (CRECI/F 8534) integrados com localizações e dimensões.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Andry Imobiliária</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>imobiliariaandry.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Édna Telles Imóveis</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>ednatellesimoveis.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa</td>
                  <td style={{ padding: "0.5rem", color: "#64748b" }}>
                    Catálogo integrado e monitorado automaticamente.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0", background: "#f0fdf4" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Versare Imóveis</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>versareimoveistga.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa (4 ofertas)</td>
                  <td style={{ padding: "0.5rem", color: "#166534" }}>
                    Acervo oficial (CRECI MT 20440-J) mapeado em 27 bairros de Tangará da Serra integrado no radar.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0", background: "#f0fdf4" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>HabitaBem</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>habitabem.com.br</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>
                    ✓ Coleta Ativa (3 empreendimentos)
                  </td>
                  <td style={{ padding: "0.5rem", color: "#166534" }}>
                    Lançamentos e loteamentos da construtora (34 anos em TGA, Alto da Boa Vista) integrados com
                    geolocalização.
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e2e8f0", background: "#f0fdf4" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>Potencial Administradora</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>Rua Celso Rosa Lima, Tarumã</td>
                  <td style={{ padding: "0.5rem", color: "#16a34a", fontWeight: 600 }}>✓ Coleta Ativa (3 ofertas)</td>
                  <td style={{ padding: "0.5rem", color: "#166534" }}>
                    Carteira histórica de locação e venda residencial/comercial no Núcleo Novo Tarumã e Centro
                    integrada.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
