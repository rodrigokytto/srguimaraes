import { FileText, Printer, X } from "lucide-react";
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
  const [abaAtiva, setAbaAtiva] = useState<"ficha" | "autorizacao">("ficha");
  const [tipoOperacao, setTipoOperacao] = useState<"venda" | "locacao">(tipo);

  // Formatar moeda
  const valorMoeda = (val?: number) => {
    if (!val || Number.isNaN(val)) return "R$ 0,00";
    return val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  const valorFormatado =
    tipoOperacao === "venda" ? valorMoeda(dadosImovel.precoVenda) : valorMoeda(dadosImovel.precoAluguel);

  // Dados do proprietário
  const propNome = proprietarioPrincipal?.nome || "__________________________________________________";
  const propCpf = proprietarioPrincipal?.cpfCnpj || "________________________";
  const propRg = proprietarioPrincipal?.rg || "___________________";
  const propTel = proprietarioPrincipal?.whatsapp || proprietarioPrincipal?.telefone || "___________________";
  const propProf = proprietarioPrincipal?.profissao || "________________________";
  const propCivil = proprietarioPrincipal?.estadoCivil || "Solteiro(a)";

  // Endereço do imóvel
  const dadosAny = dadosImovel as Record<string, unknown>;
  const ruaTexto =
    (dadosAny.endereco as string) || (dadosAny.logradouro as string) || "Rua ____________________________________";
  const numTexto = dadosImovel.numero || "____";
  const bairroTexto = dadosImovel.bairro || "Bairro ____________________";
  const enderecoImovel = `${ruaTexto}, nº ${numTexto}, ${bairroTexto}`;
  const cidadeEstado = `${dadosImovel.cidade || "Tangará da Serra"} - MT`;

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

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="modal-backdrop-ficha"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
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
          maxWidth: "960px",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* Cabeçalho do Modal */}
        <header
          style={{
            padding: "16px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#f8fafc",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: tipoOperacao === "venda" ? "#047857" : "#0284c7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
              }}
            >
              <FileText size={22} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 700, color: "#0f172a" }}>
                Documento Oficial Casa Nova Imóveis · {tipoOperacao === "venda" ? "VENDA" : "LOCAÇÃO"}
              </h2>
              <span style={{ fontSize: "12px", color: "#64748b" }}>
                Código do Acervo: <strong>{codigoImovel || "Imóvel Novo"}</strong> · CRECI/MT J 6949
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {/* Alternar Venda / Locação */}
            <div style={{ display: "flex", background: "#e2e8f0", padding: "2px", borderRadius: "8px" }}>
              <button
                type="button"
                onClick={() => setTipoOperacao("venda")}
                style={{
                  padding: "6px 12px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  background: tipoOperacao === "venda" ? "#047857" : "transparent",
                  color: tipoOperacao === "venda" ? "#ffffff" : "#475569",
                }}
              >
                Venda
              </button>
              <button
                type="button"
                onClick={() => setTipoOperacao("locacao")}
                style={{
                  padding: "6px 12px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  background: tipoOperacao === "locacao" ? "#0284c7" : "transparent",
                  color: tipoOperacao === "locacao" ? "#ffffff" : "#475569",
                }}
              >
                Locação
              </button>
            </div>

            {/* Alternar Folha 1 (Checklist) e Folha 2 (Autorização) */}
            <div style={{ display: "flex", background: "#f1f5f9", padding: "2px", borderRadius: "8px" }}>
              <button
                type="button"
                onClick={() => setAbaAtiva("ficha")}
                style={{
                  padding: "6px 12px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  background: abaAtiva === "ficha" ? "#0f172a" : "transparent",
                  color: abaAtiva === "ficha" ? "#ffffff" : "#475569",
                }}
              >
                1. Checklist de Captação
              </button>
              <button
                type="button"
                onClick={() => setAbaAtiva("autorizacao")}
                style={{
                  padding: "6px 12px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  background: abaAtiva === "autorizacao" ? "#0f172a" : "transparent",
                  color: abaAtiva === "autorizacao" ? "#ffffff" : "#475569",
                }}
              >
                2. Termo de Autorização
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                backgroundColor: "#047857",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              <Printer size={16} /> Imprimir A4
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

        {/* Corpo do Documento Imprimível */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "24px",
            background: "#f1f5f9",
          }}
        >
          <div
            id="area-impressao-documento-casanova"
            style={{
              maxWidth: "800px",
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
            {/* ABA 1: CHECKLIST DE CAPTAÇÃO */}
            {abaAtiva === "ficha" && (
              <div>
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
                      CASA NOVA IMÓVEIS · Tangará da Serra/MT · CRECI/MT J 6949
                    </span>
                  </div>
                  <div style={{ textAlign: "right", fontSize: "12px", fontWeight: 700 }}>
                    FOTO: [ ✓ ] &nbsp;&nbsp; CHAVE: [ {dadosImovel.numero || "___"} ] &nbsp;&nbsp; DATA: {dia}/
                    {mesExtenso.substring(0, 3)}/{ano}
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                    padding: "8px 12px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "6px",
                    marginBottom: "16px",
                    fontSize: "13px",
                  }}
                >
                  <div>
                    <strong>TIPO:</strong> {dadosImovel.tipo?.toUpperCase() || "CASA RESIDENCIAL"}
                  </div>
                  <div>
                    <strong>CÓDIGO SITE:</strong> {codigoImovel || "A CADASTRAR"}
                  </div>
                  <div style={{ gridColumn: "span 2" }}>
                    <strong>{tipoOperacao === "venda" ? "VALOR PRETENDIDO" : "VALOR DO ALUGUEL"}:</strong>{" "}
                    <span style={{ fontSize: "15px", color: "#047857", fontWeight: 800 }}>{valorFormatado}</span>
                  </div>
                </div>

                {/* 1. DOCUMENTOS PESSOAIS */}
                <section style={{ marginBottom: "16px" }}>
                  <h2
                    style={{
                      fontSize: "13px",
                      fontWeight: 800,
                      background: "#e2e8f0",
                      padding: "4px 8px",
                      margin: "0 0 8px 0",
                      borderRadius: "4px",
                    }}
                  >
                    1. DOCUMENTOS PESSOAIS DO(A)S{" "}
                    {tipoOperacao === "venda" ? "VENDEDOR(A)S" : "LOCADOR(A) QUE SERÁ FEITO CONTRATO"}:
                  </h2>
                  <div style={{ fontSize: "12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div>
                      <strong>Nome:</strong> {propNome}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                      <div>
                        <strong>[ x ] CPF:</strong> {propCpf}
                      </div>
                      <div>
                        <strong>[ x ] RG:</strong> {propRg}
                      </div>
                      <div>
                        <strong>Estado Civil:</strong> {propCivil}
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <div>
                        <strong>Profissão:</strong> {propProf}
                      </div>
                      <div>
                        <strong>Contato / WhatsApp:</strong> {propTel}
                      </div>
                    </div>
                    {proprietarioPrincipal?.conjugeNome && (
                      <div style={{ marginTop: "4px", padding: "6px", background: "#f8fafc", borderRadius: "4px" }}>
                        <div>
                          <strong>Nome Cônjuge:</strong> {proprietarioPrincipal.conjugeNome}
                        </div>
                        <div
                          style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", marginTop: "4px" }}
                        >
                          <div>
                            <strong>CPF:</strong> {proprietarioPrincipal.conjugeCpf || "—"}
                          </div>
                          <div>
                            <strong>RG:</strong> {proprietarioPrincipal.conjugeRg || "—"}
                          </div>
                          <div>
                            <strong>Contato:</strong> {proprietarioPrincipal.conjugeTelefone || "—"}
                          </div>
                        </div>
                      </div>
                    )}
                    <div style={{ marginTop: "4px" }}>
                      <strong>[ x ] Comprovante de residência / Endereço:</strong>{" "}
                      {proprietarioPrincipal?.endereco || "Rua __________________________________________________"} ·
                      Bairro: {proprietarioPrincipal?.bairro || "____________________"}
                    </div>
                  </div>
                </section>

                {/* LOCAÇÃO: CONTAS DE CONSUMO & DADOS BANCÁRIOS */}
                {tipoOperacao === "locacao" && (
                  <section style={{ marginBottom: "16px" }}>
                    <h2
                      style={{
                        fontSize: "13px",
                        fontWeight: 800,
                        background: "#e2e8f0",
                        padding: "4px 8px",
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
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div>
                        <strong>[ x ] ENERGISA:</strong> Nº UC: ___________________ <em>(Tirar foto do Medidor)</em>
                      </div>
                      <div>
                        <strong>[ x ] SAMAE Tangará:</strong> Nº UC: ___________________
                      </div>
                      <div>
                        <strong>[ x ] Condomínio:</strong> Valor: R${" "}
                        {dadosImovel.valorCondominio ? valorMoeda(dadosImovel.valorCondominio) : "0,00"} · Cobrado:
                        Junto com aluguel / Boleto
                      </div>
                      <div>
                        <strong>[ x ] IPTU do Inquilino?</strong> [ x ] SIM &nbsp; [ &nbsp; ] NÃO · Parcelado anual
                      </div>
                      <div style={{ gridColumn: "span 2", borderTop: "1px solid #cbd5e1", paddingTop: "6px" }}>
                        <strong>Dados Bancários para Repasse do Aluguel:</strong>
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr 1fr 1fr",
                            gap: "6px",
                            marginTop: "4px",
                          }}
                        >
                          <div>Banco: ____________</div>
                          <div>Agência: _______</div>
                          <div>Conta: ____________</div>
                          <div>PIX: ______________</div>
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* 2 / 3. DOCUMENTOS E DESCRIÇÃO DO IMÓVEL */}
                <section style={{ marginBottom: "16px" }}>
                  <h2
                    style={{
                      fontSize: "13px",
                      fontWeight: 800,
                      background: "#e2e8f0",
                      padding: "4px 8px",
                      margin: "0 0 8px 0",
                      borderRadius: "4px",
                    }}
                  >
                    {tipoOperacao === "venda" ? "2" : "3"}. DOCUMENTOS E CARACTERÍSTICAS DO IMÓVEL:
                  </h2>
                  <div style={{ fontSize: "12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div>
                      <strong>[ x ] Matrícula Registral:</strong>{" "}
                      {(dadosAny.numeroMatricula as string) ||
                        (dadosAny.matricula as string) ||
                        "1º Ofício de Registro de Imóveis de Tangará da Serra/MT"}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <div>
                        <strong>Terreno ($m^2$):</strong> {dadosImovel.areaTerreno || "—"} $m^2$
                      </div>
                      <div>
                        <strong>Construção / Benfeitoria ($m^2$):</strong> {dadosImovel.areaConstruida || "—"} $m^2$
                      </div>
                    </div>
                    <div>
                      <strong>Localização:</strong> {enderecoImovel}, {cidadeEstado}
                    </div>

                    {tipoOperacao === "venda" ? (
                      <div>
                        <strong>PROPOSTA & CONDIÇÕES:</strong> À vista [ x ] · Financiado [ x ] · Aceita Permuta /
                        Veículo [ &nbsp; ]
                      </div>
                    ) : (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                        <div>
                          <strong>Cobrar Pintura na Saída?</strong> [ x ] SIM · Entrega repintado ou taxa
                        </div>
                        <div>
                          <strong>Declaração de IR (DIMOB):</strong> [ x ] Proprietário declara
                        </div>
                      </div>
                    )}

                    <div style={{ marginTop: "4px" }}>
                      <strong>DESCRIÇÃO DO IMÓVEL:</strong>
                      <div
                        style={{
                          border: "1px dashed #cbd5e1",
                          padding: "8px",
                          borderRadius: "4px",
                          minHeight: "50px",
                          fontSize: "11px",
                          color: "#334155",
                          marginTop: "2px",
                        }}
                      >
                        {dadosImovel.descricao ||
                          `${dadosImovel.quartos || 3} quartos (${dadosImovel.suites || 1} suíte), sala ampla, cozinha, banheiro social, área de serviço, garagem e quintal privativo.`}
                      </div>
                    </div>

                    <div
                      style={{ display: "flex", justifyContent: "space-between", marginTop: "12px", fontSize: "11px" }}
                    >
                      <div>
                        <strong>CAPTADOR:</strong> Corretor(a) Credenciado(a) Casa Nova
                      </div>
                      <div>
                        <strong>CONFERÊNCIA:</strong> Equipe de Contratos e Vistoria
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ABA 2: TERMO OFICIAL DE AUTORIZAÇÃO */}
            {abaAtiva === "autorizacao" && (
              <div>
                {/* Cabeçalho do Termo */}
                <div
                  style={{
                    textAlign: "center",
                    borderBottom: "2px solid #0f172a",
                    paddingBottom: "12px",
                    marginBottom: "20px",
                  }}
                >
                  <h1 style={{ margin: 0, fontSize: "17px", fontWeight: 800, textTransform: "uppercase" }}>
                    AUTORIZAÇÃO PARA {tipoOperacao === "venda" ? "VENDA" : "ALUGUEL E ADMINISTRAÇÃO"} DE IMÓVEL
                  </h1>
                  <span style={{ fontSize: "12px", color: "#475569" }}>
                    RAYANNA RODRIGUES CASAGRANDE E CIA LTDA · CRECI/MT J 6949
                  </span>
                </div>

                <div
                  style={{
                    fontSize: "12px",
                    textAlign: "justify",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <p style={{ margin: 0 }}>
                    Eu, <strong>{propNome}</strong>, portador(a) da cédula de identidade RG nº <strong>{propRg}</strong>{" "}
                    e CPF nº <strong>{propCpf}</strong>, autorizo a empresa{" "}
                    <strong>RAYANNA RODRIGUES CASAGRANDE E CIA LTDA (CASA NOVA IMÓVEIS)</strong>, pessoa jurídica de
                    direito privado, registrada junto ao CRECI/MT J 6949, devidamente inscrita no CNPJ sob o nº
                    07.804.150/0001-05, endereço eletrônico contato@casanovaimoveistga.com.br, com sede à Rua Antônio
                    Hortolani, nº 581 – W, Centro no município de Tangará da Serra – MT, CEP 78.300-000, a{" "}
                    {tipoOperacao === "venda" ? "vender" : "locar e administrar"} o imóvel de minha propriedade
                    localizado em <strong>{enderecoImovel}</strong>, nesta comarca, pelo valor de{" "}
                    <strong>{valorFormatado}</strong>.
                  </p>

                  <p style={{ margin: 0 }}>
                    A presente autorização{" "}
                    {tipoOperacao === "venda"
                      ? "de venda de imóvel só perde a validade após a venda do referido imóvel ou revogação expressa"
                      : "de locação e administração do imóvel só perde a validade após a finalização do contrato de locação do imóvel ou mediante rescisão expressa do presente documento"}
                    .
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
                      valor total da venda, com possibilidade de negociação. A remuneração será devida mesmo após o
                      prazo desta autorização, desde que o comprador tenha sido apresentado pela imobiliária.
                    </p>
                  ) : (
                    <p style={{ margin: 0 }}>
                      A imobiliária receberá a remuneração de <strong>50% (cinquenta por cento)</strong> do primeiro
                      aluguel referente à intermediação, <strong>10% (dez por cento)</strong> mensal como taxa de
                      administração da locação, e percentual correspondente em eventual renovação contratual com o mesmo
                      inquilino.
                    </p>
                  )}

                  <div
                    style={{ background: "#f8fafc", padding: "10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}
                  >
                    <strong style={{ display: "block", marginBottom: "4px" }}>
                      Termo de Consentimento e Privacidade (LGPD - Lei 13.709/2018):
                    </strong>
                    <p style={{ margin: 0, fontSize: "11px", color: "#334155" }}>
                      A Casa Nova Imóveis esclarece que, devido à implantação da Lei Geral de Proteção de Dados (LGPD) e
                      suas normas determinadas no art. 6º desta lei, somos responsáveis pela forma e extensão do
                      tratamento dos seus dados pessoais coletados e mantidos em virtude da relação conosco. Ao assinar
                      o presente TERMO DE AUTORIZAÇÃO, você consente e concorda que a Casa Nova Imóveis realize o
                      tratamento desses dados com a finalidade exclusiva de cadastro e execução dos serviços
                      imobiliários, sendo certo que o armazenamento das informações será pelo prazo regulamentar de 180
                      dias.
                    </p>
                  </div>

                  <div style={{ marginTop: "24px", textAlign: "right" }}>
                    Tangará da Serra - MT, {dia} de {mesExtenso} de {ano}.
                  </div>

                  <div
                    style={{
                      marginTop: "36px",
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "32px",
                      textAlign: "center",
                    }}
                  >
                    <div>
                      <div style={{ borderTop: "1px solid #0f172a", paddingTop: "6px", margin: "0 20px" }}>
                        <strong>{propNome}</strong>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          {tipoOperacao === "venda" ? "PROPRIETÁRIO(A) / VENDEDOR(A)" : "LOCADOR(A)"}
                        </div>
                      </div>
                    </div>
                    <div>
                      <div style={{ borderTop: "1px solid #0f172a", paddingTop: "6px", margin: "0 20px" }}>
                        <strong>CASA NOVA IMÓVEIS</strong>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          CRECI/MT J 6949 · CNPJ 07.804.150/0001-05
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
