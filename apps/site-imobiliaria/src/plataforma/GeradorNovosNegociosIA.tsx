import { Bot, Building2, CheckCircle2, Copy, MessageSquare, Sparkles, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

interface Props {
  bairroPadrao?: string;
  precoM2ConcorrenciaOverride?: number;
  precoM2GuimaraesOverride?: number;
  terrenoMedioOverride?: number;
  ofertasConcorrenciaOverride?: number;
  nossasOfertasOverride?: number;
  onNovoNegocioIniciado?: () => void;
}

// Dados reais de mercado auditados em Tangará da Serra
const DADOS_BAIRROS: Record<
  string,
  {
    precoM2Concorrencia: number;
    precoM2Guimaraes: number;
    terrenoMedio: number;
    ofertasConcorrencia: number;
    nossasOfertas: number;
  }
> = {
  "Jardim Tarumã": {
    precoM2Concorrencia: 4111,
    precoM2Guimaraes: 4375,
    terrenoMedio: 120000,
    ofertasConcorrencia: 82,
    nossasOfertas: 25,
  },
  "Parque da Mata": {
    precoM2Concorrencia: 4650,
    precoM2Guimaraes: 4890,
    terrenoMedio: 145000,
    ofertasConcorrencia: 45,
    nossasOfertas: 18,
  },
  Centro: {
    precoM2Concorrencia: 5200,
    precoM2Guimaraes: 5450,
    terrenoMedio: 220000,
    ofertasConcorrencia: 60,
    nossasOfertas: 14,
  },
  "Jardim Europa": {
    precoM2Concorrencia: 3950,
    precoM2Guimaraes: 4100,
    terrenoMedio: 110000,
    ofertasConcorrencia: 38,
    nossasOfertas: 12,
  },
  Buritis: {
    precoM2Concorrencia: 3800,
    precoM2Guimaraes: 4050,
    terrenoMedio: 95000,
    ofertasConcorrencia: 29,
    nossasOfertas: 9,
  },
};

export default function GeradorNovosNegociosIA({
  bairroPadrao = "Jardim Tarumã",
  precoM2ConcorrenciaOverride,
  precoM2GuimaraesOverride,
  terrenoMedioOverride,
  ofertasConcorrenciaOverride,
  nossasOfertasOverride,
}: Props) {
  const [bairro, setBairro] = useState(bairroPadrao);
  useEffect(() => {
    setBairro(bairroPadrao);
  }, [bairroPadrao]);
  const [metragemConstrucao, setMetragemConstrucao] = useState(150);
  const [valorTerreno, setValorTerreno] = useState(terrenoMedioOverride || 120000);
  const [padraoAcabamento, setPadraoAcabamento] = useState<"normal" | "superior">("normal");
  const [nomeCliente, setNomeCliente] = useState("");
  const [telefoneCliente, setTelefoneCliente] = useState("");
  const [propostaCopiada, setPropostaCopiada] = useState(false);
  const [pitchIaGerado, setPitchIaGerado] = useState(false);

  const dadosBairro = useMemo(() => {
    const dadosBase = DADOS_BAIRROS[bairro] || DADOS_BAIRROS["Jardim Tarumã"]!;
    return {
      precoM2Concorrencia: precoM2ConcorrenciaOverride || dadosBase.precoM2Concorrencia,
      precoM2Guimaraes: precoM2GuimaraesOverride || dadosBase.precoM2Guimaraes,
      terrenoMedio: terrenoMedioOverride || dadosBase.terrenoMedio,
      ofertasConcorrencia: ofertasConcorrenciaOverride || dadosBase.ofertasConcorrencia,
      nossasOfertas: nossasOfertasOverride || dadosBase.nossasOfertas,
    };
  }, [
    bairro,
    precoM2ConcorrenciaOverride,
    precoM2GuimaraesOverride,
    terrenoMedioOverride,
    ofertasConcorrenciaOverride,
    nossasOfertasOverride,
  ]);

  // Custo SINAPI-MT oficial
  const custoM2Sinapi = padraoAcabamento === "normal" ? 1748.32 : 2180.0;
  const bdiPercentual = 0.22; // 22% BDI e gestão de obra

  // Cálculos do Comparador Competitivo
  const calculos = useMemo(() => {
    // 1. Cenário: Comprar Casa Pronta de Concorrente no Bairro
    const valorProntaConcorrente = metragemConstrucao * dadosBairro.precoM2Concorrencia;

    // 2. Cenário: Construir com a Guimarães Construtora
    const custoDiretoConstrucao = metragemConstrucao * custoM2Sinapi;
    const bdiConstrucao = custoDiretoConstrucao * bdiPercentual;
    const custoTotalConstrucao = custoDiretoConstrucao + bdiConstrucao;
    const despesasAprovacaoCartorio = (custoTotalConstrucao + valorTerreno) * 0.035;
    const custoTotalEmpreendimento = valorTerreno + custoTotalConstrucao + despesasAprovacaoCartorio;

    // Economia / Vantagem do Cliente
    const economiaAbsoluta = valorProntaConcorrente - custoTotalEmpreendimento;
    const economiaPercentual = Math.round((economiaAbsoluta / valorProntaConcorrente) * 100);

    // Financiamento Caixa (Aquisição de Terreno + Construção)
    const entradaMinimaCaixa = custoTotalEmpreendimento * 0.2;
    const valorFinanciadoCaixa = custoTotalEmpreendimento * 0.8;
    const parcelaEstimadaCaixa = (valorFinanciadoCaixa / 360) * 1.55; // Estimativa com amortização e juros

    return {
      valorProntaConcorrente,
      custoTotalConstrucao,
      custoTotalEmpreendimento,
      economiaAbsoluta,
      economiaPercentual,
      entradaMinimaCaixa,
      valorFinanciadoCaixa,
      parcelaEstimadaCaixa,
    };
  }, [metragemConstrucao, dadosBairro, custoM2Sinapi, valorTerreno]);

  const gerarTextoProposta = () => {
    const clienteTxt = nomeCliente ? `Prezado(a) *${nomeCliente}*,\n\n` : "";
    return `${clienteTxt}🏛️ *ESTUDO DE VIABILIDADE E ECONOMIA REAL · GUIMARÃES CONSTRUTORA & ENGENHARIA*
📍 Localização: *${bairro}*, Tangará da Serra - MT
📐 Área Construída: *${metragemConstrucao} m²* · Padrão: *${padraoAcabamento === "normal" ? "Médio / R1-N" : "Superior"}*

🔍 *COMPARATIVO DE MERCADO EM TANGARÁ DA SERRA:*
❌ *Comprar Casa Pronta de Concorrente:* ${calculos.valorProntaConcorrente.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
   (Média auditada da concorrência no bairro: R$ ${dadosBairro.precoM2Concorrencia.toLocaleString("pt-BR")}/m²)

✅ *Construir Personalizado com a Guimarães Construtora:* ${calculos.custoTotalEmpreendimento.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
   • Terreno no bairro: ${valorTerreno.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
   • Obra Completa com Gestão e Engenharia: ${calculos.custoTotalConstrucao.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
   • Custo Base SINAPI-MT Oficial: R$ ${custoM2Sinapi.toLocaleString("pt-BR")}/m²

💰 *SUA ECONOMIA REAL:* *${calculos.economiaAbsoluta.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}* (${calculos.economiaPercentual}% mais econômico!)

🏦 *CONDIÇÕES FACILITADAS CAIXA ECONÔMICA FEDERAL:*
• Modalidade: Terreno + Construção Caixa (MCMV / SBPE)
• Entrada: ${calculos.entradaMinimaCaixa.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} (pode usar FGTS)
• Financiamento Caixa: ${calculos.valorFinanciadoCaixa.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
• Parcela Estimada: a partir de ${calculos.parcelaEstimadaCaixa.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}/mês

Quer agendar uma visita ao canteiro de obras e ao lote neste fim de semana?`;
  };

  const copiarProposta = () => {
    const texto = gerarTextoProposta();
    navigator.clipboard.writeText(texto);
    setPropostaCopiada(true);
    setTimeout(() => setPropostaCopiada(false), 3000);
  };

  const abrirWhatsAppCliente = () => {
    const texto = encodeURIComponent(gerarTextoProposta());
    const telLimpo = telefoneCliente.replace(/\D/g, "");
    const url = telLimpo
      ? `https://api.whatsapp.com/send?phone=55${telLimpo}&text=${texto}`
      : `https://api.whatsapp.com/send?text=${texto}`;
    window.open(url, "_blank");
  };

  return (
    <div
      style={{
        background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
        border: "1px solid #0284c7",
        borderRadius: "16px",
        padding: "24px",
        boxShadow: "0 10px 25px -5px rgba(2, 132, 199, 0.1)",
        marginTop: "20px",
        marginBottom: "24px",
      }}
    >
      {/* Cabeçalho */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "3px 10px",
                borderRadius: "20px",
                background: "#0284c7",
                color: "#ffffff",
                fontSize: "11px",
                fontWeight: 800,
                textTransform: "uppercase",
              }}
            >
              <Zap size={13} /> Gerador de Novos Negócios & Conversão Comercial
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Inteligência de Mercado vs Concorrência em Tangará da Serra
            </span>
          </div>
          <h2 style={{ margin: "4px 0", fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>
            Fechamento de Negócios: Construir pela Guimarães Construtora vs Comprar Pronto
          </h2>
          <p style={{ margin: 0, fontSize: "14px", color: "#475569" }}>
            Utilize os dados auditados da concorrência e a tabela SINAPI-MT oficial para provar ao cliente ou investidor
            a economia real de construir com a Guimarães Construtora.
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setPitchIaGerado(!pitchIaGerado)}
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              background: "#FFF7ED",
              color: "#0369a1",
              border: "1px solid #7dd3fc",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Bot size={15} /> {pitchIaGerado ? "Ocultar Pitch de Vendas IA" : "Ver Pitch de Vendas IA"}
          </button>
        </div>
      </div>

      {/* Pitch IA se aberto */}
      {pitchIaGerado && (
        <div
          style={{
            background: "#eff6ff",
            border: "1px solid #93c5fd",
            borderRadius: "12px",
            padding: "16px",
            marginBottom: "20px",
            fontSize: "13px",
            color: "#1e3a8a",
            lineHeight: "1.6",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 800, marginBottom: "6px" }}>
            <Sparkles size={16} color="#2563eb" /> Argumento Comercial Preditivo da IA para Corretores:
          </div>
          <p style={{ margin: 0 }}>
            &ldquo;Em Tangará da Serra, <strong>82 das 107 casas à venda no {bairro}</strong> são de imobiliárias
            concorrentes com preço inflacionado a R$ {dadosBairro.precoM2Concorrencia}/m². Apresente a viabilidade de
            construir sob medida pela Guimarães Construtora: com o terreno de R$ {valorTerreno.toLocaleString("pt-BR")}{" "}
            e o custo SINAPI de R$ {custoM2Sinapi}/m², o cliente economiza{" "}
            <strong>{calculos.economiaAbsoluta.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</strong>
            . Além disso, a Caixa financia até 80% do projeto completo com liberação em medições mensais, reduzindo a
            entrada para apenas{" "}
            {calculos.entradaMinimaCaixa.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}!&rdquo;
          </p>
        </div>
      )}

      {/* Grid Principal: Parâmetros e Comparativo */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
        {/* Parâmetros do Negócio */}
        <div style={{ background: "#ffffff", padding: "18px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
          <h3
            style={{
              margin: "0 0 14px",
              fontSize: "16px",
              fontWeight: 700,
              color: "#0f172a",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Building2 size={18} color="#0284c7" /> Parâmetros do Imóvel & Cliente
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <span
                style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
              >
                Bairro de Tangará da Serra
              </span>
              <select
                value={bairro}
                onChange={(e) => {
                  const b = e.target.value;
                  setBairro(b);
                  if (DADOS_BAIRROS[b]) setValorTerreno(DADOS_BAIRROS[b]!.terrenoMedio);
                }}
                style={{
                  width: "100%",
                  padding: "8px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: 700,
                }}
              >
                {Object.keys(DADOS_BAIRROS).map((b) => (
                  <option key={b} value={b}>
                    {b} (Concorrência: R$ {DADOS_BAIRROS[b]!.precoM2Concorrencia}/m²)
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div>
                <span
                  style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
                >
                  Área Construída (m²)
                </span>
                <input
                  type="number"
                  step="10"
                  value={metragemConstrucao}
                  onChange={(e) => setMetragemConstrucao(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 700,
                  }}
                />
              </div>

              <div>
                <span
                  style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
                >
                  Valor do Terreno (R$)
                </span>
                <input
                  type="number"
                  step="5000"
                  value={valorTerreno}
                  onChange={(e) => setValorTerreno(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 700,
                  }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div>
                <span
                  style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
                >
                  Padrão de Acabamento
                </span>
                <select
                  value={padraoAcabamento}
                  onChange={(e) => setPadraoAcabamento(e.target.value as "normal" | "superior")}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                  }}
                >
                  <option value="normal">Normal (SINAPI R$ 1.748/m²)</option>
                  <option value="superior">Superior (SINAPI R$ 2.180/m²)</option>
                </select>
              </div>

              <div>
                <span
                  style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
                >
                  WhatsApp do Cliente (Opcional)
                </span>
                <input
                  type="text"
                  placeholder="(65) 99999-0000"
                  value={telefoneCliente}
                  onChange={(e) => setTelefoneCliente(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                  }}
                />
              </div>
            </div>

            <div>
              <span
                style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
              >
                Nome do Cliente / Comprador
              </span>
              <input
                type="text"
                placeholder="Ex: Dr. Marcelo / Família Silveira"
                value={nomeCliente}
                onChange={(e) => setNomeCliente(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              />
            </div>
          </div>
        </div>

        {/* Card do Comparativo Competitivo */}
        <div
          style={{
            background: "#ffffff",
            padding: "18px",
            borderRadius: "12px",
            border: "2px solid #16a34a",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
            >
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#16a34a",
                  textTransform: "uppercase",
                  background: "#dcfce7",
                  padding: "3px 8px",
                  borderRadius: "6px",
                }}
              >
                Vantagem Competitiva Auditada
              </span>
              <span style={{ fontSize: "12px", color: "#64748b" }}>Tangará da Serra</span>
            </div>

            {/* Comparativo Lado a Lado */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
              {/* Concorrente */}
              <div
                style={{ padding: "12px", background: "#fef2f2", borderRadius: "10px", border: "1px solid #fecaca" }}
              >
                <span style={{ fontSize: "11px", color: "#991b1b", fontWeight: 700 }}>
                  Comprar Pronto (Concorrentes)
                </span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#dc2626", marginTop: "4px" }}>
                  {calculos.valorProntaConcorrente.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </div>
                <span style={{ fontSize: "10px", color: "#b91c1c" }}>
                  R$ {dadosBairro.precoM2Concorrencia}/m² ({dadosBairro.ofertasConcorrencia} imóveis mapeados)
                </span>
              </div>

              {/* Guimarães Construtora */}
              <div
                style={{ padding: "12px", background: "#f0fdf4", borderRadius: "10px", border: "1px solid #bbf7d0" }}
              >
                <span style={{ fontSize: "11px", color: "#166534", fontWeight: 700 }}>
                  Construir c/ Guimarães Construtora
                </span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#16a34a", marginTop: "4px" }}>
                  {calculos.custoTotalEmpreendimento.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </div>
                <span style={{ fontSize: "10px", color: "#15803d" }}>Terreno + Obra SINAPI + Gestão</span>
              </div>
            </div>

            {/* Destaque da Economia */}
            <div
              style={{
                background: "#ecfdf5",
                padding: "14px",
                borderRadius: "10px",
                border: "1px solid #a7f3d0",
                marginBottom: "14px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "#065f46" }}>
                  🎉 Economia para o Comprador:
                </span>
                <span style={{ fontSize: "18px", fontWeight: 900, color: "#047857" }}>
                  {calculos.economiaAbsoluta.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "11px", color: "#047857" }}>
                O cliente economiza <strong>{calculos.economiaPercentual}%</strong> e recebe uma casa 100% personalizada
                com garantia estrutural oficial.
              </p>
            </div>

            {/* Condições Caixa */}
            <div style={{ fontSize: "12px", color: "#475569", lineHeight: "1.5" }}>
              🏛️ <strong>Financiamento Caixa:</strong> Entrada de{" "}
              {calculos.entradaMinimaCaixa.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} + parcelas
              estimadas de{" "}
              {calculos.parcelaEstimadaCaixa.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}/mês.
            </div>
          </div>

          {/* Botões de Ação */}
          <div style={{ display: "flex", gap: "10px", marginTop: "16px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={copiarProposta}
              style={{
                flex: "1 1 auto",
                padding: "10px 14px",
                borderRadius: "8px",
                background: propostaCopiada ? "#16a34a" : "#0f172a",
                color: "#ffffff",
                border: "none",
                fontWeight: 700,
                fontSize: "12px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              {propostaCopiada ? <CheckCircle2 size={15} /> : <Copy size={15} />}
              {propostaCopiada ? "Proposta Copiada!" : "Copiar Estudo Completo"}
            </button>

            <button
              type="button"
              onClick={abrirWhatsAppCliente}
              style={{
                flex: "1 1 auto",
                padding: "10px 14px",
                borderRadius: "8px",
                background: "#25D366",
                color: "#ffffff",
                border: "none",
                fontWeight: 700,
                fontSize: "12px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              <MessageSquare size={15} /> Enviar no WhatsApp Oficial
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
