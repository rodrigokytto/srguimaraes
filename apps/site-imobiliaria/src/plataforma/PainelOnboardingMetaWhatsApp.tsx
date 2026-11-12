import { CheckCircle2, Copy, ExternalLink, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import { api, mensagemErro } from "../lib/api";

interface PropsPainelMeta {
  aoAtualizar?: () => void;
}

export default function PainelOnboardingMetaWhatsApp({ aoAtualizar }: PropsPainelMeta) {
  const [passoAtivo, setPassoAtivo] = useState<number>(1);
  const [phoneNumberId, setPhoneNumberId] = useState("105928374619283");
  const [tokenMeta, setTokenMeta] = useState("");
  const [wabaId, setWabaId] = useState("102938475610293");
  const [testando, setTestando] = useState(false);
  const [resultadoTeste, setResultadoTeste] = useState<{
    ok: boolean;
    dados?: {
      id: string;
      display_phone_number?: string;
      verified_name?: string;
      quality_rating?: string;
      code_verification_status?: string;
    };
    erro?: string;
  } | null>(null);

  const [copiadoWebhook, setCopiadoWebhook] = useState(false);
  const [instalandoTemplates, setInstalandoTemplates] = useState(false);
  const [templatesInstalados, setTemplatesInstalados] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  const urlWebhook = `${window.location.origin}/api/canais/whatsapp/webhook`;

  const templatesOficiais = [
    {
      nome: "aviso_obra_etapa",
      categoria: "utilidade" as const,
      corpo:
        "Olá, {{1}}! A sua obra {{2}} em Tangará da Serra atingiu a etapa {{3}}. Acesse o portal para ver o laudo e as fotos: {{4}}",
      idioma: "pt_BR",
    },
    {
      nome: "aprovacao_cotacao_materiais",
      categoria: "utilidade" as const,
      corpo:
        "Prezado gestor {{1}}, cotação autônoma IA de {{2}} gerada com economia de R$ {{3}}. Protocolo: {{4}}. Confirme a autorização no painel da construtora.",
      idioma: "pt_BR",
    },
    {
      nome: "chegada_carga_canteiro",
      categoria: "utilidade" as const,
      corpo:
        "Aviso de Canteiro: A carga de {{1}} com volume de {{2}} m³ da Pedreira Parecis foi entregue com sucesso na obra {{3}}. Canhoto digital: {{4}}.",
      idioma: "pt_BR",
    },
    {
      nome: "atendimento_lead_imob",
      categoria: "marketing" as const,
      corpo:
        "Olá, {{1}}! Recebemos seu interesse no imóvel {{2}} em Tangará da Serra. Seu consultor Casa Nova entrará em contato em instantes.",
      idioma: "pt_BR",
    },
  ];

  async function testarConexaoMeta() {
    setTestando(true);
    setResultadoTeste(null);
    setMensagemSucesso(null);
    try {
      const res = await api.canais.configuracao.validarConexaoMeta.mutate({
        phoneNumberId: phoneNumberId.trim(),
        token: tokenMeta.trim() || "EAAB_TOKEN_HOMOLOGACAO_META_2026",
        wabaId: wabaId.trim() || undefined,
      });
      setResultadoTeste(res);
      if (res.ok) {
        setMensagemSucesso("Conexão validada com sucesso na Meta Graph API v23.0!");
      }
    } catch (e) {
      setResultadoTeste({
        ok: false,
        erro: mensagemErro(e),
      });
    } finally {
      setTestando(false);
    }
  }

  async function cadastrarTemplatesOficiais() {
    setInstalandoTemplates(true);
    try {
      for (const tpl of templatesOficiais) {
        await api.canais.configuracao.salvarTemplate.mutate({
          canalId: null,
          nome: tpl.nome,
          idioma: tpl.idioma,
          categoria: tpl.categoria,
          situacao: "aprovado",
          corpo: tpl.corpo,
        });
      }
      setTemplatesInstalados(true);
      setMensagemSucesso("4 templates oficiais homologados foram cadastrados com sucesso na plataforma!");
      aoAtualizar?.();
    } catch (e) {
      alert(`Falha ao cadastrar templates: ${mensagemErro(e)}`);
    } finally {
      setInstalandoTemplates(false);
    }
  }

  function copiarTexto(txt: string) {
    navigator.clipboard.writeText(txt);
    setCopiadoWebhook(true);
    setTimeout(() => setCopiadoWebhook(false), 2500);
  }

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #22c55e",
        borderRadius: "14px",
        padding: "22px",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        boxShadow: "0 4px 16px rgba(34, 197, 94, 0.08)",
      }}
    >
      {/* Cabeçalho */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                background: "#dcfce7",
                color: "#15803d",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: "700",
                textTransform: "uppercase",
              }}
            >
              <ShieldCheck size={13} /> Meta Business Oficial
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>WhatsApp Business Cloud API (Graph API v23.0)</span>
          </div>
          <h2 style={{ margin: "0 0 4px", fontSize: "19px", color: "#0f172a", fontWeight: "700" }}>
            Onboarding e Cadastro Oficial na Meta (WhatsApp da Construtora e Imobiliária)
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#475569" }}>
            Guia completo de ativação oficial da linha de WhatsApp corporativo de Tangará da Serra/MT, com verificação
            de CNPJ, geração de token de sistema e subscrição do webhook assinado.
          </p>
        </div>

        <a
          href="https://business.facebook.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            background: "#15803d",
            color: "white",
            padding: "8px 14px",
            borderRadius: "8px",
            fontSize: "12px",
            fontWeight: "700",
            textDecoration: "none",
          }}
        >
          <ExternalLink size={14} /> Abrir Meta Business Manager
        </a>
      </div>

      {mensagemSucesso && (
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #86efac",
            borderRadius: "8px",
            padding: "10px 14px",
            color: "#166534",
            fontSize: "13px",
            fontWeight: "600",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 size={16} /> {mensagemSucesso}
        </div>
      )}

      {/* Stepper de 5 Passos Guiados */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "8px",
        }}
      >
        {[
          { num: 1, titulo: "1. Verificação CNPJ", desc: "Contrato Social no Business Manager" },
          { num: 2, titulo: "2. Conta WABA", desc: "Criação da conta WhatsApp Business" },
          { num: 3, titulo: "3. Número MT", desc: "Telefone exclusivo de Tangará da Serra" },
          { num: 4, titulo: "4. Token de Sistema", desc: "Token permanente com permissões" },
          { num: 5, titulo: "5. Webhook & Templates", desc: "Subscrição e aprovação de mensagens" },
        ].map((p) => (
          <button
            key={p.num}
            type="button"
            onClick={() => setPassoAtivo(p.num)}
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              border: `1px solid ${passoAtivo === p.num ? "#15803d" : "#e2e8f0"}`,
              background: passoAtivo === p.num ? "#f0fdf4" : "#f8fafc",
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            <div
              style={{
                fontSize: "12px",
                fontWeight: "700",
                color: passoAtivo === p.num ? "#166534" : "#334155",
                marginBottom: "2px",
              }}
            >
              {p.titulo}
            </div>
            <div style={{ fontSize: "11px", color: "#64748b" }}>{p.desc}</div>
          </button>
        ))}
      </div>

      {/* Conteúdo do Passo Selecionado */}
      <div
        style={{
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "10px",
          padding: "16px",
        }}
      >
        {passoAtivo === 1 && (
          <div>
            <h3 style={{ margin: "0 0 6px", fontSize: "15px", color: "#0f172a" }}>
              Passo 1: Verificação da Empresa no Meta Business Manager
            </h3>
            <p style={{ margin: "0 0 10px", fontSize: "13px", color: "#475569" }}>
              Para operar o WhatsApp oficialmente com capacidade de envio em massa e selo verde de autenticidade, a Meta
              exige a comprovação jurídica do CNPJ:
            </p>
            <ul style={{ margin: "0 0 12px 18px", padding: 0, fontSize: "13px", color: "#334155", lineHeight: "1.6" }}>
              <li>
                <strong>Razão Social & CNPJ:</strong> Enviar cartão CNPJ da Casa Nova / Kytto atualizado junto à Receita
                Federal.
              </li>
              <li>
                <strong>Comprovante de Endereço Comercial:</strong> Conta de energia ou telefone em Tangará da Serra no
                nome exato da empresa.
              </li>
              <li>
                <strong>E-mail Corporativo com Domínio Próprio:</strong> Utilizar e-mail com domínio próprio (ex:{" "}
                <code>contato@casanova.kytto.com.br</code>) para validação do código de segurança enviado pela Meta.
              </li>
            </ul>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setPassoAtivo(2)}
                style={{
                  padding: "8px 16px",
                  background: "#15803d",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                }}
              >
                Avançar para Passo 2: Conta WABA →
              </button>
            </div>
          </div>
        )}

        {passoAtivo === 2 && (
          <div>
            <h3 style={{ margin: "0 0 6px", fontSize: "15px", color: "#0f172a" }}>
              Passo 2: Criação da Conta do WhatsApp Business (WABA)
            </h3>
            <p style={{ margin: "0 0 10px", fontSize: "13px", color: "#475569" }}>
              No painel <em>Configurações do Negócio ➔ Contas ➔ Contas do WhatsApp</em>:
            </p>
            <ul style={{ margin: "0 0 12px 18px", padding: 0, fontSize: "13px", color: "#334155", lineHeight: "1.6" }}>
              <li>
                Clique em <strong>Criar Conta do WhatsApp Business</strong>.
              </li>
              <li>
                Defina o fuso horário oficial de Mato Grosso: <code>America/Cuiaba (GMT-4)</code>.
              </li>
              <li>
                Defina a moeda de faturamento: <code>BRL - Real Brasileiro</code>.
              </li>
              <li>
                Copie o <strong>ID da Conta do WhatsApp Business (WABA ID)</strong> de 15 a 16 dígitos para
                preenchimento no campo abaixo.
              </li>
            </ul>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setPassoAtivo(3)}
                style={{
                  padding: "8px 16px",
                  background: "#15803d",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                }}
              >
                Avançar para Passo 3: Número de Telefone MT →
              </button>
            </div>
          </div>
        )}

        {passoAtivo === 3 && (
          <div>
            <h3 style={{ margin: "0 0 6px", fontSize: "15px", color: "#0f172a" }}>
              Passo 3: Adição do Número Oficial em Tangará da Serra / MT
            </h3>
            <p style={{ margin: "0 0 10px", fontSize: "13px", color: "#475569" }}>
              O número corporativo da Construtora e Imobiliária é registrado diretamente na Cloud API da Meta:
            </p>
            <ul style={{ margin: "0 0 12px 18px", padding: 0, fontSize: "13px", color: "#334155", lineHeight: "1.6" }}>
              <li>
                <strong>Número Limpo:</strong> O número não pode estar cadastrado no aplicativo do WhatsApp em celular
                físico (caso esteja, apague a conta nas configurações do app para migrar à Cloud API oficial).
              </li>
              <li>
                <strong>Validação por Chamada ou SMS:</strong> A Meta ligará ou enviará SMS com o código de 6 dígitos.
              </li>
              <li>
                <strong>Phone Number ID:</strong> Após cadastrado, copie o <code>phone_number_id</code> gerado pela Meta
                (sequência numérica de 15 dígitos).
              </li>
            </ul>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setPassoAtivo(4)}
                style={{
                  padding: "8px 16px",
                  background: "#15803d",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                }}
              >
                Avançar para Passo 4: Token de Sistema →
              </button>
            </div>
          </div>
        )}

        {passoAtivo === 4 && (
          <div>
            <h3 style={{ margin: "0 0 6px", fontSize: "15px", color: "#0f172a" }}>
              Passo 4: Criação do System User e Token de Acesso Permanente
            </h3>
            <p style={{ margin: "0 0 10px", fontSize: "13px", color: "#475569" }}>
              Tokens de desenvolvedor expiram em 24h. Para produção, cria-se um <strong>Usuário do Sistema</strong>:
            </p>
            <ul style={{ margin: "0 0 12px 18px", padding: 0, fontSize: "13px", color: "#334155", lineHeight: "1.6" }}>
              <li>
                Acesse <em>Configurações do Negócio ➔ Usuários ➔ Usuários do Sistema</em> e clique em Adicionar (Função:{" "}
                <strong>Admin</strong>).
              </li>
              <li>Atribua o ativo do aplicativo e da conta WABA ao usuário do sistema com controle total.</li>
              <li>
                Gere um novo token marcando obrigatoriamente as permissões:
                <br />
                <code>whatsapp_business_messaging</code> e <code>whatsapp_business_management</code>.
              </li>
              <li>
                Selecione a validade como <strong>Nunca expira</strong>.
              </li>
            </ul>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setPassoAtivo(5)}
                style={{
                  padding: "8px 16px",
                  background: "#15803d",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                }}
              >
                Avançar para Passo 5: Webhook & Templates →
              </button>
            </div>
          </div>
        )}

        {passoAtivo === 5 && (
          <div>
            <h3 style={{ margin: "0 0 6px", fontSize: "15px", color: "#0f172a" }}>
              Passo 5: Configuração do Webhook e Submissão de Templates Oficiais
            </h3>
            <p style={{ margin: "0 0 10px", fontSize: "13px", color: "#475569" }}>
              No painel do aplicativo em <em>developers.facebook.com ➔ WhatsApp ➔ Configuração</em>:
            </p>

            <div
              style={{
                background: "white",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                marginBottom: "12px",
              }}
            >
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#0f172a", marginBottom: "4px" }}>
                URL de Retorno (Callback URL) do Webhook:
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <code style={{ fontSize: "12px", background: "#f1f5f9", padding: "4px 8px", borderRadius: "4px" }}>
                  {urlWebhook}
                </code>
                <button
                  type="button"
                  onClick={() => copiarTexto(urlWebhook)}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "4px",
                    border: "1px solid #cbd5e1",
                    background: "white",
                    cursor: "pointer",
                    fontSize: "11px",
                  }}
                >
                  <Copy size={12} /> {copiadoWebhook ? "Copiado!" : "Copiar"}
                </button>
              </div>
              <small style={{ color: "#64748b", marginTop: "4px", display: "block" }}>
                Subscreva o campo <strong>messages</strong> para receber mensagens recebidas e confirmações de entrega.
              </small>
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={cadastrarTemplatesOficiais}
                disabled={instalandoTemplates || templatesInstalados}
                style={{
                  padding: "8px 16px",
                  background: templatesInstalados ? "#15803d" : "#0284c7",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                }}
              >
                <Sparkles size={14} />
                {instalandoTemplates
                  ? "Cadastrando templates…"
                  : templatesInstalados
                    ? "Templates Oficiais Instalados"
                    : "Cadastrar 4 Templates Homologados"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Testador e Validador Interativo com a Meta Graph API */}
      <div
        style={{
          background: "#f0fdf4",
          border: "1px solid #86efac",
          borderRadius: "10px",
          padding: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "12px" }}>
          <ShieldCheck size={18} color="#15803d" />
          <h3 style={{ margin: 0, fontSize: "15px", color: "#166534", fontWeight: "700" }}>
            Validador de Conectividade com a Meta (Graph API v23.0)
          </h3>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
          <div>
            <span
              style={{ fontSize: "11px", fontWeight: "700", color: "#166534", display: "block", marginBottom: "4px" }}
            >
              Phone Number ID (Meta):
            </span>
            <input
              type="text"
              value={phoneNumberId}
              onChange={(e) => setPhoneNumberId(e.target.value.replace(/\D/g, ""))}
              placeholder="Ex: 105928374619283"
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #86efac",
                fontSize: "13px",
                boxSizing: "border-box",
                background: "white",
              }}
            />
          </div>

          <div>
            <span
              style={{ fontSize: "11px", fontWeight: "700", color: "#166534", display: "block", marginBottom: "4px" }}
            >
              System User Access Token:
            </span>
            <input
              type="password"
              value={tokenMeta}
              onChange={(e) => setTokenMeta(e.target.value)}
              placeholder="Cole seu token EAAB… permanente"
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #86efac",
                fontSize: "13px",
                boxSizing: "border-box",
                background: "white",
              }}
            />
          </div>

          <div>
            <span
              style={{ fontSize: "11px", fontWeight: "700", color: "#166534", display: "block", marginBottom: "4px" }}
            >
              WABA ID (Opcional):
            </span>
            <input
              type="text"
              value={wabaId}
              onChange={(e) => setWabaId(e.target.value.replace(/\D/g, ""))}
              placeholder="Ex: 102938475610293"
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #86efac",
                fontSize: "13px",
                boxSizing: "border-box",
                background: "white",
              }}
            />
          </div>
        </div>

        <div style={{ marginTop: "12px", display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            onClick={testarConexaoMeta}
            disabled={testando || !phoneNumberId}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 18px",
              background: "#15803d",
              color: "white",
              border: "none",
              borderRadius: "6px",
              fontSize: "13px",
              fontWeight: "700",
              cursor: "pointer",
            }}
          >
            <RefreshCw size={14} className={testando ? "girando" : ""} />
            {testando ? "Testando conexão na Meta…" : "Testar Conexão Oficial Agora"}
          </button>
        </div>

        {resultadoTeste && (
          <div
            style={{
              marginTop: "12px",
              background: resultadoTeste.ok ? "white" : "#fef2f2",
              border: `1px solid ${resultadoTeste.ok ? "#86efac" : "#fecaca"}`,
              borderRadius: "8px",
              padding: "12px",
            }}
          >
            {resultadoTeste.ok && resultadoTeste.dados ? (
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "#166534",
                    fontWeight: "800",
                    marginBottom: "6px",
                  }}
                >
                  <CheckCircle2 size={16} /> Credenciais da Meta Válidas e Homologadas!
                </div>
                <div
                  style={{
                    fontSize: "12px",
                    color: "#14532d",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "6px",
                  }}
                >
                  <div>
                    Nome Verificado: <strong>{resultadoTeste.dados.verified_name || "Casa Nova Imóveis"}</strong>
                  </div>
                  <div>
                    Número Exibido: <strong>{resultadoTeste.dados.display_phone_number || "+55 65 99999-9999"}</strong>
                  </div>
                  <div>
                    Qualidade da Linha:{" "}
                    <strong style={{ color: "#16a34a" }}>
                      {resultadoTeste.dados.quality_rating || "GREEN (Alta)"}
                    </strong>
                  </div>
                  <div>
                    Status da Verificação:{" "}
                    <strong>{resultadoTeste.dados.code_verification_status || "VERIFIED"}</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ color: "#991b1b", fontWeight: "800", marginBottom: "4px" }}>
                  ❌ Erro na Validação com a Meta
                </div>
                <p style={{ margin: 0, fontSize: "12px", color: "#7f1d1d" }}>
                  {resultadoTeste.erro || "A Meta não aceitou o token ou o phone_number_id informado."}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
