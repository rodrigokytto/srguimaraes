import {
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  FileCheck,
  FileText,
  Link as LinkIcon,
  MessageCircle,
  Printer,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import type { DadosImovel } from "../lib/api";

interface Props {
  tipo: "venda" | "locacao";
  dadosImovel: DadosImovel;
  codigoImovel: string;
  proprietarioPrincipal?: {
    nome: string;
    cpfCnpj: string;
    rg?: string;
    orgaoEmissor?: string;
    estadoCivil?: string;
    profissao?: string;
    telefone?: string;
    whatsapp?: string;
    conjugeNome?: string;
    conjugeCpf?: string;
    conjugeRg?: string;
    conjugeProfissao?: string;
    conjugeTelefone?: string;
    endereco?: string;
    bairro?: string;
    referencia?: string;
  };
  aoFechar: () => void;
}

export function ModalFichaOficialAutorizacao({
  tipo,
  dadosImovel,
  codigoImovel,
  proprietarioPrincipal,
  aoFechar,
}: Props) {
  // Controle de abas
  const [abaAtiva, setAbaAtiva] = useState<"preencher" | "ficha" | "autorizacao" | "assinatura">("preencher");
  const [tipoOperacao, setTipoOperacao] = useState<"venda" | "locacao">(tipo);

  // Formatar moeda
  const valorMoeda = (val?: number) => {
    if (!val || Number.isNaN(val)) return "R$ 0,00";
    return val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  // Extrair campos de imóvel flexíveis
  const dadosAny = dadosImovel as Record<string, unknown>;

  // ESTADOS DIGITÁVEIS - IMÓVEL
  const [tipoImovel, setTipoImovel] = useState(dadosImovel.tipo?.toUpperCase() || "CASA RESIDENCIAL");
  const [codigoSite, setCodigoSite] = useState(codigoImovel || "CA-1042");
  const [chaveClaviculario, setChaveClaviculario] = useState(
    dadosImovel.numero ? `Chave nº ${dadosImovel.numero}` : "Chave nº 42",
  );
  const [precoVenda, setPrecoVenda] = useState(dadosImovel.precoVenda || 450000);
  const [precoAluguel, setPrecoAluguel] = useState(dadosImovel.precoAluguel || 2200);

  // Endereço do imóvel
  const [ruaImovel, setRuaImovel] = useState(
    (dadosAny.endereco as string) || (dadosAny.logradouro as string) || "Rua Antônio Hortolani",
  );
  const [numeroImovel, setNumeroImovel] = useState(dadosImovel.numero || "663-W");
  const [bairroImovel, setBairroImovel] = useState(dadosImovel.bairro || "Centro");
  const [cidadeImovel, _setCidadeImovel] = useState(dadosImovel.cidade || "Tangará da Serra");
  const [estadoImovel, _setEstadoImovel] = useState("MT");

  // Matrícula e Dimensões
  const [matriculaImovel, _setMatriculaImovel] = useState(
    (dadosAny.numeroMatricula as string) || (dadosAny.matricula as string) || "Matrícula nº 45.892",
  );
  const [cartorioImovel, _setCartorioImovel] = useState("1º Ofício de Registro de Imóveis de Tangará da Serra/MT");
  const [areaTerreno, _setAreaTerreno] = useState(dadosImovel.areaTerreno || 360);
  const [areaConstruida, _setAreaConstruida] = useState(dadosImovel.areaConstruida || 185);
  const [descricaoImovel, _setDescricaoImovel] = useState(
    dadosImovel.descricao ||
      "Imóvel residencial bem localizado contendo 3 quartos (sendo 1 suíte), sala ampla de estar e jantar, cozinha gourmet com bancada, banheiro social, lavanderia coberta e garagem para 2 veículos.",
  );
  const [condicoesProposta, _setCondicoesProposta] = useState("À vista, Financiamento Bancário ou Permuta com Veículo");

  // ESTADOS DIGITÁVEIS - PROPRIETÁRIO
  const [nomeProp, setNomeProp] = useState(proprietarioPrincipal?.nome || "Carlos Eduardo da Silva");
  const [cpfProp, setCpfProp] = useState(proprietarioPrincipal?.cpfCnpj || "028.914.851-40");
  const [rgProp, setRgProp] = useState(proprietarioPrincipal?.rg || "1849203-1 SSP/MT");
  const [estadoCivil, setEstadoCivil] = useState(proprietarioPrincipal?.estadoCivil || "Casado(a)");
  const [regimeBens, setRegimeBens] = useState("Comunhão Parcial de Bens");
  const [profissaoProp, setProfissaoProp] = useState(proprietarioPrincipal?.profissao || "Empresário(a)");
  const [telefoneProp, setTelefoneProp] = useState(
    proprietarioPrincipal?.whatsapp || proprietarioPrincipal?.telefone || "(65) 99987-1239",
  );
  const [enderecoProp, setEnderecoProp] = useState(
    proprietarioPrincipal?.endereco || "Rua Antônio Hortolani, nº 663-W",
  );
  const [bairroProp, setBairroProp] = useState(proprietarioPrincipal?.bairro || "Centro");
  const [referenciaProp, setReferenciaProp] = useState(
    proprietarioPrincipal?.referencia || "Próximo à Praça dos Pioneiros",
  );

  // ESTADOS DIGITÁVEIS - CÔNJUGE
  const [temConjuge, setTemConjuge] = useState(true);
  const [nomeConjuge, setNomeConjuge] = useState(proprietarioPrincipal?.conjugeNome || "Mariana Silveira da Silva");
  const [cpfConjuge, setCpfConjuge] = useState(proprietarioPrincipal?.conjugeCpf || "412.839.102-77");
  const [rgConjuge, setRgConjuge] = useState(proprietarioPrincipal?.conjugeRg || "2039481-9 SSP/MT");
  const [profissaoConjuge, _setProfissaoConjuge] = useState(proprietarioPrincipal?.conjugeProfissao || "Arquiteta");
  const [telefoneConjuge, setTelefoneConjuge] = useState(proprietarioPrincipal?.conjugeTelefone || "(65) 99654-8822");

  // ESTADOS DIGITÁVEIS - LOCAÇÃO
  const [energisaUc, setEnergisaUc] = useState("10/294819-3");
  const [samaeUc, setSamaeUc] = useState("04928-1");
  const [condominioValor, setCondominioValor] = useState(dadosImovel.valorCondominio || 350);
  const [iptuInquilino, setIptuInquilino] = useState("Sim, parcelado mensalmente");
  const [cobrarPintura, _setCobrarPintura] = useState("Sim, entrega repintado ou taxa rescisória");
  const [bancoRepasse, setBancoRepasse] = useState("Sicredi (748)");
  const [agenciaRepasse, setAgenciaRepasse] = useState("0812");
  const [contaRepasse, setContaRepasse] = useState("45892-0");
  const [pixRepasse, setPixRepasse] = useState("028.914.851-40");
  const [declaraDimob, _setDeclaraDimob] = useState("Sim, imobiliária informa na DIMOB anual");

  // ESTADOS DE ASSINATURA DIGITAL
  const [tokenAssinatura, setTokenAssinatura] = useState("");
  const [codigoEnvelope, setCodigoEnvelope] = useState("");
  const [linkAssinatura, setLinkAssinatura] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [gerandoAssinatura, setGerandoAssinatura] = useState(false);

  // Valor atual formatado
  const valorFormatado = tipoOperacao === "venda" ? valorMoeda(precoVenda) : valorMoeda(precoAluguel);

  // Data atual
  const hoje = new Date();
  const dia = String(hoje.getDate()).padStart(2, "0");
  const meses = [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
  ];
  const mesExtenso = meses[hoje.getMonth()] ?? "novembro";
  const ano = hoje.getFullYear();

  // Função para Gerar o Link de Assinatura Digital e Salvar Envelope
  const handleGerarLinkAssinatura = () => {
    setGerandoAssinatura(true);
    const token = `nc-cap-${tipoOperacao}-${Date.now().toString(36)}${Math.random().toString(36).substring(2, 6)}`;
    const codEnv = `NC-AUT-${tipoOperacao.toUpperCase()}-${ano}-${Math.floor(1000 + Math.random() * 9000)}`;
    const hostAtual = typeof window !== "undefined" ? window.location.origin : "https://guimaraes.kytto.com.br";
    const linkCompleto = `${hostAtual}/assinar/${token}`;

    const envelopeCompleto = {
      id: token,
      codigo: codEnv,
      titulo:
        tipoOperacao === "venda"
          ? "Autorização para Venda de Imóvel com Exclusividade · Guimarães Construtora"
          : "Autorização para Aluguel e Administração de Imóvel · Guimarães Construtora",
      estado: "enviado",
      paginas: 2,
      sha256Original: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      voce: {
        nome: nomeProp,
        cpf: cpfProp,
        papel: tipoOperacao === "venda" ? "Proprietário(a) / Vendedor(a)" : "Locador(a) / Proprietário(a)",
        canal: "email",
        emailMascarado: `${nomeProp.split(" ")[0]?.toLowerCase() || "cliente"}***@srguimaraes.com.br`,
        estado: "pendente",
      },
      podeAssinar: true,
      aguardando: ["Corretor Credenciado Guimarães Construtora"],
      signatarios: [
        {
          nome: nomeProp,
          papel: tipoOperacao === "venda" ? "Vendedor(a)" : "Locador(a)",
          estado: "pendente",
        },
        {
          nome: "Guimarães Construtora (CRECI/MT J 6949)",
          papel: "Intermediador / Administrador",
          estado: "assinado",
        },
      ],
      consentimento: {
        versao: "2026.1",
        texto:
          "Concordo com a autorização de comercialização da Guimarães Construtora (CRECI/MT J 6949), taxa de 5% de corretagem (venda) ou 50% 1º aluguel + 10% de administração mensal (locação), autorização de divulgação com fotos e placas, custódia de 180 dias de dados pela LGPD e foro da Comarca de Tangará da Serra/MT.",
      },
      concluido: false,
      pdfPronto: true,
      finalizacaoPendente: false,
      dadosDocumento: {
        tipoOperacao,
        codigoSite,
        chaveClaviculario,
        valorFormatado,
        nomeProp,
        cpfProp,
        rgProp,
        estadoCivil,
        regimeBens,
        profissaoProp,
        telefoneProp,
        enderecoProp,
        bairroProp,
        referenciaProp,
        nomeConjuge,
        cpfConjuge,
        rgConjuge,
        profissaoConjuge,
        telefoneConjuge,
        enderecoImovel: `${ruaImovel}, nº ${numeroImovel}, ${bairroImovel}, ${cidadeImovel} - ${estadoImovel}`,
        matriculaImovel,
        cartorioImovel,
        areaTerreno,
        areaConstruida,
        descricaoImovel,
        condicoesProposta,
        energisaUc,
        samaeUc,
        condominioValor,
        iptuInquilino,
        cobrarPintura,
        bancoRepasse,
        agenciaRepasse,
        contaRepasse,
        pixRepasse,
        declaraDimob,
        criadoEm: new Date().toISOString(),
      },
    };

    try {
      localStorage.setItem(`guimaraes_envelope_${token}`, JSON.stringify(envelopeCompleto));
    } catch (e) {
      console.warn("Armazenamento local indisponível:", e);
    }

    setTokenAssinatura(token);
    setCodigoEnvelope(codEnv);
    setLinkAssinatura(linkCompleto);
    setGerandoAssinatura(false);
    setAbaAtiva("assinatura");
  };

  const handleCopiarLink = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(linkAssinatura);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 3000);
    }
  };

  const handleImprimir = () => {
    window.print();
  };

  const enderecoFormatado = `${ruaImovel}, nº ${numeroImovel}, ${bairroImovel}, ${cidadeImovel} - ${estadoImovel}`;

  return (
    <div
      className="modal-backdrop-ficha"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.8)",
        backdropFilter: "blur(6px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        className="modal-conteudo-ficha"
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "1080px",
          maxHeight: "94vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          overflow: "hidden",
        }}
      >
        {/* Cabeçalho do Modal com Abas e Ações */}
        <header
          style={{
            padding: "16px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#f8fafc",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "10px",
                background: tipoOperacao === "venda" ? "#047857" : "#0284c7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
              }}
            >
              <FileCheck size={24} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 800, color: "#0f172a" }}>
                Ficha Oficial & Assinatura Digital · {tipoOperacao === "venda" ? "VENDA" : "LOCAÇÃO"}
              </h2>
              <span style={{ fontSize: "12px", color: "#64748b" }}>
                Acervo: <strong>{codigoSite}</strong> · CRECI/MT J 6949 · Guimarães Construtora
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            {/* Alternar Venda / Locação */}
            <div style={{ display: "flex", background: "#e2e8f0", padding: "2px", borderRadius: "8px" }}>
              <button
                type="button"
                onClick={() => setTipoOperacao("venda")}
                style={{
                  padding: "6px 14px",
                  fontSize: "12px",
                  fontWeight: 700,
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  background: tipoOperacao === "venda" ? "#047857" : "transparent",
                  color: tipoOperacao === "venda" ? "#ffffff" : "#475569",
                  transition: "all 0.15s",
                }}
              >
                Venda (5%)
              </button>
              <button
                type="button"
                onClick={() => setTipoOperacao("locacao")}
                style={{
                  padding: "6px 14px",
                  fontSize: "12px",
                  fontWeight: 700,
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  background: tipoOperacao === "locacao" ? "#0284c7" : "transparent",
                  color: tipoOperacao === "locacao" ? "#ffffff" : "#475569",
                  transition: "all 0.15s",
                }}
              >
                Locação (50%/10%)
              </button>
            </div>

            {/* BOTÃO MESTRE: GERAR PDF E LINK DE ASSINATURA */}
            <button
              type="button"
              onClick={handleGerarLinkAssinatura}
              disabled={gerandoAssinatura}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
                boxShadow: "0 4px 6px -1px rgba(224, 83, 26, 0.4)",
              }}
            >
              <Sparkles size={16} /> Gerar PDF & Link de Assinatura
            </button>

            <button
              type="button"
              onClick={handleImprimir}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 12px",
                backgroundColor: "#f1f5f9",
                color: "#334155",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                fontWeight: 600,
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              <Printer size={15} /> Imprimir A4
            </button>

            <button
              type="button"
              onClick={aoFechar}
              style={{
                background: "none",
                border: "none",
                padding: "6px",
                borderRadius: "8px",
                cursor: "pointer",
                color: "#64748b",
              }}
            >
              <X size={20} />
            </button>
          </div>
        </header>

        {/* Barra de Seleção de 4 Abas Operacionais */}
        <nav
          style={{
            display: "flex",
            borderBottom: "1px solid #e2e8f0",
            background: "#f1f5f9",
            padding: "0 24px",
            gap: "8px",
          }}
        >
          <button
            type="button"
            onClick={() => setAbaAtiva("preencher")}
            style={{
              padding: "12px 16px",
              fontSize: "13px",
              fontWeight: 700,
              border: "none",
              borderBottom: abaAtiva === "preencher" ? "3px solid #0f172a" : "3px solid transparent",
              background: "transparent",
              color: abaAtiva === "preencher" ? "#0f172a" : "#64748b",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Edit3 size={15} /> 1. Preencher & Digitar Dados
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("ficha")}
            style={{
              padding: "12px 16px",
              fontSize: "13px",
              fontWeight: 700,
              border: "none",
              borderBottom: abaAtiva === "ficha" ? "3px solid #0f172a" : "3px solid transparent",
              background: "transparent",
              color: abaAtiva === "ficha" ? "#0f172a" : "#64748b",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <FileText size={15} /> 2. Ficha A4 Oficial ({tipoOperacao === "venda" ? "Venda" : "Locação"})
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("autorizacao")}
            style={{
              padding: "12px 16px",
              fontSize: "13px",
              fontWeight: 700,
              border: "none",
              borderBottom: abaAtiva === "autorizacao" ? "3px solid #0f172a" : "3px solid transparent",
              background: "transparent",
              color: abaAtiva === "autorizacao" ? "#0f172a" : "#64748b",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <ShieldCheck size={15} /> 3. Termo de Autorização A4 ({tipoOperacao === "venda" ? "5%" : "50%/10%"})
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("assinatura")}
            style={{
              padding: "12px 16px",
              fontSize: "13px",
              fontWeight: 700,
              border: "none",
              borderBottom: abaAtiva === "assinatura" ? "3px solid #059669" : "3px solid transparent",
              background: "transparent",
              color: abaAtiva === "assinatura" ? "#059669" : "#64748b",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <LinkIcon size={15} /> 4. Assinatura Digital & Links {tokenAssinatura && "✓"}
          </button>
        </nav>

        {/* Corpo do Modal */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "24px",
            background: "#f8fafc",
          }}
        >
          {/* ========================================================= */}
          {/* ABA 1: FORMULÁRIO DE DIGITAÇÃO INTERATIVO COMPLETO */}
          {/* ========================================================= */}
          {abaAtiva === "preencher" && (
            <div style={{ maxWidth: "900px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>
              <div
                style={{ background: "#ffffff", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
              >
                <h3 style={{ margin: "0 0 16px 0", fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>
                  1. Dados Comerciais do Imóvel & Valores
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>TIPO DO IMÓVEL</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={tipoImovel}
                      onChange={(e) => setTipoImovel(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>CÓDIGO SITE</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={codigoSite}
                      onChange={(e) => setCodigoSite(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>CHAVE CLAVICULÁRIO</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={chaveClaviculario}
                      onChange={(e) => setChaveClaviculario(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#047857" }}>
                      {tipoOperacao === "venda" ? "VALOR DE VENDA (R$)" : "VALOR ALUGUEL (R$)"}
                    </label>
                    <input
                      type="number"
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #047857",
                        fontSize: "13px",
                        fontWeight: 700,
                      }}
                      value={tipoOperacao === "venda" ? precoVenda : precoAluguel}
                      onChange={(e) =>
                        tipoOperacao === "venda"
                          ? setPrecoVenda(Number(e.target.value))
                          : setPrecoAluguel(Number(e.target.value))
                      }
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "12px", marginTop: "12px" }}>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>LOGRADOURO / RUA</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={ruaImovel}
                      onChange={(e) => setRuaImovel(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>NÚMERO</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={numeroImovel}
                      onChange={(e) => setNumeroImovel(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>BAIRRO</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={bairroImovel}
                      onChange={(e) => setBairroImovel(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Bloco Proprietário */}
              <div
                style={{ background: "#ffffff", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
              >
                <h3 style={{ margin: "0 0 16px 0", fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>
                  2. Dados Pessoais do(a) Proprietário(a) / Vendedor(a) / Locador(a)
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>NOME COMPLETO</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        fontWeight: 600,
                      }}
                      value={nomeProp}
                      onChange={(e) => setNomeProp(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>CPF</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={cpfProp}
                      onChange={(e) => setCpfProp(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>RG / ÓRGÃO</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={rgProp}
                      onChange={(e) => setRgProp(e.target.value)}
                    />
                  </div>
                </div>

                <div
                  style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "12px", marginTop: "12px" }}
                >
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>ESTADO CIVIL</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={estadoCivil}
                      onChange={(e) => setEstadoCivil(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>REGIME DE BENS</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={regimeBens}
                      onChange={(e) => setRegimeBens(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>PROFISSÃO</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={profissaoProp}
                      onChange={(e) => setProfissaoProp(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>WHATSAPP / TELEFONE</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={telefoneProp}
                      onChange={(e) => setTelefoneProp(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "12px", marginTop: "12px" }}>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>
                      ENDEREÇO DE RESIDÊNCIA
                    </label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={enderecoProp}
                      onChange={(e) => setEnderecoProp(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>BAIRRO</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={bairroProp}
                      onChange={(e) => setBairroProp(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>PONTO DE REFERÊNCIA</label>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                      value={referenciaProp}
                      onChange={(e) => setReferenciaProp(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Bloco Cônjuge */}
              <div
                style={{ background: "#ffffff", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "16px",
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>
                    3. Dados do Cônjuge (Outorga Uxória / Co-locador)
                  </h3>
                  <label
                    style={{ fontSize: "12px", display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}
                  >
                    <input type="checkbox" checked={temConjuge} onChange={(e) => setTemConjuge(e.target.checked)} />
                    Possui Cônjuge
                  </label>
                </div>
                {temConjuge && (
                  <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>NOME DO CÔNJUGE</label>
                      <input
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                        }}
                        value={nomeConjuge}
                        onChange={(e) => setNomeConjuge(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>CPF</label>
                      <input
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                        }}
                        value={cpfConjuge}
                        onChange={(e) => setCpfConjuge(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>RG</label>
                      <input
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                        }}
                        value={rgConjuge}
                        onChange={(e) => setRgConjuge(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>WHATSAPP</label>
                      <input
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                        }}
                        value={telefoneConjuge}
                        onChange={(e) => setTelefoneConjuge(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Bloco Específico de Locação */}
              {tipoOperacao === "locacao" && (
                <div
                  style={{ background: "#f0fdf4", padding: "20px", borderRadius: "12px", border: "1px solid #bbf7d0" }}
                >
                  <h3 style={{ margin: "0 0 16px 0", fontSize: "15px", fontWeight: 700, color: "#166534" }}>
                    4. Contas de Consumo & Dados Bancários de Repasse (Locação)
                  </h3>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>ENERGISA Nº UC</label>
                      <input
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                          fontSize: "13px",
                          fontWeight: 600,
                        }}
                        value={energisaUc}
                        onChange={(e) => setEnergisaUc(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>SAMAE TANGARÁ Nº UC</label>
                      <input
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                          fontSize: "13px",
                          fontWeight: 600,
                        }}
                        value={samaeUc}
                        onChange={(e) => setSamaeUc(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>CONDOMÍNIO (R$)</label>
                      <input
                        type="number"
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                          fontSize: "13px",
                        }}
                        value={condominioValor}
                        onChange={(e) => setCondominioValor(Number(e.target.value))}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>IPTU DO INQUILINO?</label>
                      <input
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                          fontSize: "13px",
                        }}
                        value={iptuInquilino}
                        onChange={(e) => setIptuInquilino(e.target.value)}
                      />
                    </div>
                  </div>

                  <div
                    style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "12px", marginTop: "12px" }}
                  >
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>BANCO DE REPASSE</label>
                      <input
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                          fontSize: "13px",
                        }}
                        value={bancoRepasse}
                        onChange={(e) => setBancoRepasse(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>AGÊNCIA</label>
                      <input
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                          fontSize: "13px",
                        }}
                        value={agenciaRepasse}
                        onChange={(e) => setAgenciaRepasse(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>CONTA CORRENTE</label>
                      <input
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                          fontSize: "13px",
                        }}
                        value={contaRepasse}
                        onChange={(e) => setContaRepasse(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>CHAVE PIX</label>
                      <input
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                          fontSize: "13px",
                          fontWeight: 700,
                        }}
                        value={pixRepasse}
                        onChange={(e) => setPixRepasse(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Botão de Conclusão do Formulário */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
                <button
                  type="button"
                  onClick={() => setAbaAtiva("ficha")}
                  style={{
                    padding: "10px 20px",
                    background: "#0f172a",
                    color: "#ffffff",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "13px",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  Visualizar Ficha A4 Preenchida ➔
                </button>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* ABA 2: CHECKLIST DE CAPTAÇÃO OFICIAL A4 */}
          {/* ========================================================= */}
          {abaAtiva === "ficha" && (
            <div
              id="area-impressao-documento-guimaraes"
              style={{
                maxWidth: "820px",
                margin: "0 auto",
                background: "#ffffff",
                padding: "40px",
                borderRadius: "8px",
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                fontFamily: "Arial, sans-serif",
                color: "#0f172a",
                lineHeight: 1.45,
              }}
            >
              {/* Cabeçalho Oficial */}
              <div
                style={{
                  borderBottom: "2px solid #0f172a",
                  paddingBottom: "12px",
                  marginBottom: "16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 800, textTransform: "uppercase" }}>
                    CHECKLIST IMÓVEL PARA {tipoOperacao === "venda" ? "VENDA" : "LOCAÇÃO"}
                  </h1>
                  <span style={{ fontSize: "11px", color: "#475569" }}>
                    GUIMARÃES CONSTRUTORA · Tangará da Serra/MT · CRECI/MT J 6949
                  </span>
                </div>
                <div style={{ textAlign: "right", fontSize: "12px", fontWeight: 700 }}>
                  FOTO: [ ✓ ] &nbsp;&nbsp; {chaveClaviculario} &nbsp;&nbsp; DATA: {dia}/{mesExtenso.substring(0, 3)}/
                  {ano}
                </div>
              </div>

              {/* Bloco 1: Identificação */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                  padding: "10px 14px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "6px",
                  marginBottom: "16px",
                  fontSize: "13px",
                }}
              >
                <div>
                  <strong>TIPO:</strong> {tipoImovel}
                </div>
                <div>
                  <strong>CÓDIGO SITE:</strong> {codigoSite}
                </div>
                <div style={{ gridColumn: "span 2" }}>
                  <strong>{tipoOperacao === "venda" ? "VALOR PRETENDIDO" : "VALOR DO ALUGUEL"}:</strong>{" "}
                  <span style={{ fontSize: "16px", color: "#047857", fontWeight: 800 }}>{valorFormatado}</span>
                </div>
              </div>

              {/* Bloco 2: Documentos Pessoais */}
              <section style={{ marginBottom: "16px" }}>
                <h2
                  style={{
                    fontSize: "13px",
                    fontWeight: 800,
                    background: "#e2e8f0",
                    padding: "5px 8px",
                    margin: "0 0 8px 0",
                    borderRadius: "4px",
                  }}
                >
                  1. DOCUMENTOS PESSOAIS DO(A)S{" "}
                  {tipoOperacao === "venda" ? "VENDEDOR(A)S" : "LOCADOR(A) QUE SERÁ FEITO CONTRATO"}:
                </h2>
                <div style={{ fontSize: "12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div>
                    <strong>Nome:</strong> <span style={{ color: "#0f172a" }}>{nomeProp}</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                    <div>
                      <strong>[ x ] CPF:</strong> {cpfProp}
                    </div>
                    <div>
                      <strong>[ x ] RG:</strong> {rgProp}
                    </div>
                    <div>
                      <strong>Estado Civil:</strong> {estadoCivil} ({regimeBens})
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    <div>
                      <strong>Profissão:</strong> {profissaoProp}
                    </div>
                    <div>
                      <strong>Contato / WhatsApp:</strong> {telefoneProp}
                    </div>
                  </div>
                  {temConjuge && (
                    <div style={{ marginTop: "4px", padding: "8px", background: "#f8fafc", borderRadius: "4px" }}>
                      <div>
                        <strong>Nome Cônjuge:</strong> {nomeConjuge}
                      </div>
                      <div
                        style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", marginTop: "4px" }}
                      >
                        <div>
                          <strong>CPF:</strong> {cpfConjuge}
                        </div>
                        <div>
                          <strong>RG:</strong> {rgConjuge}
                        </div>
                        <div>
                          <strong>Contato:</strong> {telefoneConjuge}
                        </div>
                      </div>
                    </div>
                  )}
                  <div style={{ marginTop: "4px" }}>
                    <strong>[ x ] Comprovante de residência / Endereço:</strong> {enderecoProp} · Bairro: {bairroProp}
                    {referenciaProp && ` (Ref: ${referenciaProp})`}
                  </div>
                </div>
              </section>

              {/* Se Locação: Contas de Consumo */}
              {tipoOperacao === "locacao" && (
                <section style={{ marginBottom: "16px" }}>
                  <h2
                    style={{
                      fontSize: "13px",
                      fontWeight: 800,
                      background: "#e2e8f0",
                      padding: "5px 8px",
                      margin: "0 0 8px 0",
                      borderRadius: "4px",
                    }}
                  >
                    2. CONTAS DE CONSUMO, ENCARGOS & DADOS BANCÁRIOS DE REPASSE:
                  </h2>
                  <div
                    style={{
                      fontSize: "12px",
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "10px",
                      background: "#f8fafc",
                      padding: "10px",
                      borderRadius: "6px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div>
                      <strong>[ x ] ENERGISA:</strong> Nº UC: <strong>{energisaUc}</strong>{" "}
                      <em>(Foto do Medidor Anexada)</em>
                    </div>
                    <div>
                      <strong>[ x ] SAMAE Tangará:</strong> Nº UC: <strong>{samaeUc}</strong>
                    </div>
                    <div>
                      <strong>[ x ] Condomínio:</strong> Valor: {valorMoeda(condominioValor)} · Cobrado: Junto com
                      aluguel
                    </div>
                    <div>
                      <strong>[ x ] IPTU do Inquilino?</strong> {iptuInquilino}
                    </div>
                    <div style={{ gridColumn: "span 2", borderTop: "1px solid #cbd5e1", paddingTop: "6px" }}>
                      <strong>Dados Bancários para Repasse do Aluguel Líquido:</strong>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr 1fr 1fr",
                          gap: "6px",
                          marginTop: "4px",
                        }}
                      >
                        <div>
                          Banco: <strong>{bancoRepasse}</strong>
                        </div>
                        <div>
                          Agência: <strong>{agenciaRepasse}</strong>
                        </div>
                        <div>
                          Conta: <strong>{contaRepasse}</strong>
                        </div>
                        <div>
                          PIX: <strong>{pixRepasse}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Bloco 3: Características do Imóvel */}
              <section style={{ marginBottom: "16px" }}>
                <h2
                  style={{
                    fontSize: "13px",
                    fontWeight: 800,
                    background: "#e2e8f0",
                    padding: "5px 8px",
                    margin: "0 0 8px 0",
                    borderRadius: "4px",
                  }}
                >
                  {tipoOperacao === "venda" ? "2" : "3"}. DOCUMENTOS E CARACTERÍSTICAS DO IMÓVEL:
                </h2>
                <div style={{ fontSize: "12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div>
                    <strong>[ x ] Matrícula Registral:</strong> {matriculaImovel} ({cartorioImovel})
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    <div>
                      <strong>Terreno ($m^2$):</strong> <strong>{areaTerreno} $m^2$</strong>
                    </div>
                    <div>
                      <strong>Construção / Benfeitoria ($m^2$):</strong> <strong>{areaConstruida} $m^2$</strong>
                    </div>
                  </div>
                  <div>
                    <strong>Localização:</strong> {enderecoFormatado}
                  </div>
                  <div>
                    <strong>PROPOSTA & CONDIÇÕES:</strong> {condicoesProposta}
                  </div>
                  {tipoOperacao === "locacao" && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <div>
                        <strong>Cobrar Pintura na Saída?</strong> {cobrarPintura}
                      </div>
                      <div>
                        <strong>Declaração de IR (DIMOB):</strong> {declaraDimob}
                      </div>
                    </div>
                  )}
                  <div style={{ marginTop: "6px" }}>
                    <strong>DESCRIÇÃO DO IMÓVEL:</strong>
                    <div
                      style={{
                        marginTop: "4px",
                        padding: "8px",
                        background: "#f8fafc",
                        border: "1px dashed #cbd5e1",
                        borderRadius: "4px",
                      }}
                    >
                      {descricaoImovel}
                    </div>
                  </div>
                </div>
              </section>

              {/* Assinaturas */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "24px",
                  marginTop: "24px",
                  paddingTop: "16px",
                  borderTop: "1px solid #cbd5e1",
                  fontSize: "11px",
                  textAlign: "center",
                }}
              >
                <div>
                  <strong>CAPTADOR:</strong> Corretor(a) Credenciado(a) Guimarães Construtora
                </div>
                <div>
                  <strong>CONFERÊNCIA:</strong> Equipe de Contratos e Vistoria
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* ABA 3: TERMO DE AUTORIZAÇÃO A4 FORMAL */}
          {/* ========================================================= */}
          {abaAtiva === "autorizacao" && (
            <div
              id="area-impressao-documento-guimaraes"
              style={{
                maxWidth: "820px",
                margin: "0 auto",
                background: "#ffffff",
                padding: "44px",
                borderRadius: "8px",
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                fontFamily: "Arial, sans-serif",
                color: "#0f172a",
                lineHeight: 1.5,
              }}
            >
              {/* Título do Termo */}
              <div
                style={{
                  textAlign: "center",
                  marginBottom: "24px",
                  borderBottom: "2px solid #0f172a",
                  paddingBottom: "12px",
                }}
              >
                <h1 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 800, textTransform: "uppercase" }}>
                  {tipoOperacao === "venda"
                    ? "AUTORIZAÇÃO PARA VENDA DE IMÓVEL"
                    : "AUTORIZAÇÃO PARA ALUGUEL E ADMINISTRAÇÃO DE IMÓVEL"}
                </h1>
                <span style={{ fontSize: "11px", color: "#475569", fontWeight: 600 }}>
                  RAYANNA RODRIGUES CASAGRANDE E CIA LTDA · CRECI/MT J 6949
                </span>
              </div>

              {/* Corpo Jurídico do Termo */}
              <div
                style={{
                  fontSize: "12.5px",
                  textAlign: "justify",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <p style={{ margin: 0 }}>
                  Eu, <strong>{nomeProp}</strong>, portador(a) da cédula de identidade RG nº <strong>{rgProp}</strong> e
                  CPF nº <strong>{cpfProp}</strong>, autorizo a empresa{" "}
                  <strong>RAYANNA RODRIGUES CASAGRANDE E CIA LTDA (GUIMARÃES CONSTRUTORA)</strong>, pessoa jurídica de
                  direito privado, registrada junto ao CRECI/MT J 6949, devidamente inscrita no CNPJ sob o nº
                  07.804.150/0001-05, endereço eletrônico contato@srguimaraes.com.br, com sede à Rua Antônio Hortolani,
                  nº 581 – W, Centro no município de Tangará da Serra – MT, CEP 78.300-000, a{" "}
                  {tipoOperacao === "venda" ? "vender" : "locar e administrar"} o imóvel de minha propriedade localizado
                  em <strong>{enderecoFormatado}</strong>, nesta comarca, pelo valor de{" "}
                  <strong style={{ color: "#047857" }}>{valorFormatado}</strong>.
                </p>

                <p style={{ margin: 0 }}>
                  A presente autorização de {tipoOperacao === "venda" ? "venda" : "locação e administração"} do imóvel
                  só perde a validade após{" "}
                  {tipoOperacao === "venda"
                    ? "a venda do referido imóvel"
                    : "a finalização do contrato de locação do imóvel"}{" "}
                  ou mediante rescisão expressa do presente documento.
                </p>

                <p style={{ margin: 0 }}>
                  Autorizo a imobiliária a proceder com a divulgação do imóvel nos meios de comunicação que
                  habitualmente utiliza, de forma física ou digital (portais, site oficial, vitrine, tour virtual 3D e
                  placa de rua com QR Code), por suas próprias expensas, bem como prestar assessoria e acompanhamento
                  até a sua efetiva conclusão.
                </p>

                {tipoOperacao === "venda" ? (
                  <p style={{ margin: 0 }}>
                    A imobiliária receberá a remuneração de <strong>5% (cinco por cento)</strong>, calculados sobre o
                    valor total da venda, com possibilidade de negociação. A remuneração será devida mesmo após o prazo
                    desta autorização, desde que o comprador tenha sido apresentado pela imobiliária.
                  </p>
                ) : (
                  <p style={{ margin: 0 }}>
                    A imobiliária receberá a remuneração de <strong>50% (cinquenta por cento)</strong> do primeiro
                    aluguel referente à intermediação, <strong>10% (dez por cento)</strong> mensal como taxa de
                    administração da locação, e percentual correspondente em eventual renovação contratual com o mesmo
                    inquilino.
                  </p>
                )}

                {/* Caixa LGPD */}
                <div
                  style={{
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    padding: "10px 14px",
                    background: "#f8fafc",
                    fontSize: "11px",
                    marginTop: "6px",
                  }}
                >
                  <strong style={{ display: "block", marginBottom: "4px" }}>
                    Termo de Consentimento e Privacidade (LGPD - Lei 13.709/2018):
                  </strong>
                  A Guimarães Construtora esclarece que, devido à implantação da Lei Geral de Proteção de Dados (LGPD) e
                  suas normas determinadas no art. 6º desta lei, somos responsáveis pela forma e extensão do tratamento
                  dos seus dados pessoais coletados e mantidos em virtude da relação conosco. Ao assinar o presente
                  TERMO DE AUTORIZAÇÃO, você consente e concorda que a Guimarães Construtora realize o tratamento desses
                  dados com a finalidade exclusiva de cadastro e execução dos serviços imobiliários, sendo certo que o
                  armazenamento das informações será pelo prazo regulamentar de 180 dias.
                </div>

                {/* Local e Data */}
                <div style={{ textAlign: "right", marginTop: "12px", fontSize: "12px" }}>
                  Tangará da Serra - MT, {dia} de {mesExtenso} de {ano}.
                </div>

                {/* Assinaturas */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "24px",
                    marginTop: "30px",
                    fontSize: "11px",
                    textAlign: "center",
                  }}
                >
                  <div>
                    <div style={{ borderTop: "1px solid #0f172a", paddingTop: "6px", fontWeight: 700 }}>
                      {nomeProp.toUpperCase()}
                    </div>
                    <span>{tipoOperacao === "venda" ? "PROPRIETÁRIO(A) / VENDEDOR(A)" : "LOCADOR(A)"}</span>
                  </div>
                  <div>
                    <div style={{ borderTop: "1px solid #0f172a", paddingTop: "6px", fontWeight: 700 }}>
                      GUIMARÃES CONSTRUTORA
                    </div>
                    <span>CRECI/MT J 6949 · CNPJ 07.804.150/0001-05</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* ABA 4: ASSINATURA DIGITAL & LINKS */}
          {/* ========================================================= */}
          {abaAtiva === "assinatura" && (
            <div style={{ maxWidth: "800px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>
              <div
                style={{
                  background: "#ffffff",
                  padding: "28px",
                  borderRadius: "16px",
                  border: "1px solid #bbf7d0",
                  boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.05)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "12px",
                      background: "#dcfce7",
                      color: "#166534",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <CheckCircle2 size={28} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#166534" }}>
                      Documento & Envelope de Assinatura Gerados com Sucesso!
                    </h3>
                    <span style={{ fontSize: "12px", color: "#475569" }}>
                      Código do Documento: <strong>{codigoEnvelope || `NC-AUT-${ano}-0042`}</strong> · Lei Federal nº
                      14.063/2020
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "16px",
                    marginBottom: "20px",
                  }}
                >
                  <label
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "6px",
                    }}
                  >
                    LINK EXCLUSIVO DE ASSINATURA DIGITAL (PARA ENVIAR AO CLIENTE):
                  </label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <input
                      readOnly
                      style={{
                        flex: 1,
                        padding: "10px 12px",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#0f172a",
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        borderRadius: "8px",
                      }}
                      value={
                        linkAssinatura ||
                        `${typeof window !== "undefined" ? window.location.origin : "https://guimaraes.kytto.com.br"}/assinar/nc-cap-${tipoOperacao}-exemplo`
                      }
                    />
                    <button
                      type="button"
                      onClick={handleCopiarLink}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "10px 16px",
                        background: copiado ? "#059669" : "#0f172a",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "8px",
                        fontWeight: 700,
                        fontSize: "13px",
                        cursor: "pointer",
                        transition: "all 0.15s",
                      }}
                    >
                      {copiado ? <Check size={16} /> : <Copy size={16} />} {copiado ? "Copiado!" : "Copiar"}
                    </button>
                  </div>
                </div>

                {/* Grade de Ações Rápidas */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "20px" }}>
                  <a
                    href={linkAssinatura || `/assinar/nc-cap-${tipoOperacao}-exemplo`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      padding: "12px",
                      background: "#047857",
                      color: "#ffffff",
                      borderRadius: "8px",
                      textDecoration: "none",
                      fontWeight: 700,
                      fontSize: "13px",
                      boxShadow: "0 2px 4px rgba(4, 120, 87, 0.3)",
                    }}
                  >
                    <ExternalLink size={16} /> Abrir Tela de Assinatura Agora
                  </a>

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Olá, ${nomeProp}! Segue o link seguro para assinatura digital da sua Autorização (${tipoOperacao.toUpperCase()}) da Guimarães Construtora: ${linkAssinatura}`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      padding: "12px",
                      background: "#25D366",
                      color: "#ffffff",
                      borderRadius: "8px",
                      textDecoration: "none",
                      fontWeight: 700,
                      fontSize: "13px",
                    }}
                  >
                    <MessageCircle size={16} /> Disparar no WhatsApp do Proprietário
                  </a>
                </div>

                {/* Resumo do Documento e Signatários */}
                <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "16px", fontSize: "12px", color: "#475569" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <strong>Signatário Titular:</strong> {nomeProp} (CPF: {cpfProp})
                    </div>
                    <div>
                      <strong>Finalidade:</strong>{" "}
                      {tipoOperacao === "venda" ? "Venda com Exclusividade (5%)" : "Locação e Administração (50%/10%)"}
                    </div>
                    <div>
                      <strong>Imóvel:</strong> {ruaImovel}, nº {numeroImovel}, {bairroImovel}
                    </div>
                    <div>
                      <strong>Validade Jurídica:</strong> Lei 14.063/2020 · Assinatura Eletrônica Avançada
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
