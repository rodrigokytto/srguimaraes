import {
  Building2,
  Car,
  CheckCircle2,
  Flame,
  MessageCircle,
  Send,
  ShieldCheck,
  Tractor,
  TrendingDown,
  Wrench,
} from "lucide-react";
import { useMemo, useState } from "react";
import { calcularSimulacaoConsorcio, formatarMoeda, TABELAS_ADMINISTRADORAS } from "../lib/consorcios/motor-consorcios";
import { reais } from "../lib/formato";
import type { AdministradoraConsorcio, CategoriaConsorcio } from "../types/consorcio";

interface CotaContempladaExemplo {
  id: string;
  titulo: string;
  administradora: string;
  categoria: CategoriaConsorcio;
  valorCredito: number;
  valorEntrada: number;
  prazoRestanteMeses: number;
  valorParcelaMensal: number;
  descricao: string;
  status: "disponivel" | "reservada" | "vendida";
}

const COTAS_EXEMPLO: CotaContempladaExemplo[] = [
  {
    id: "cota-1",
    titulo: "Cota Contemplada Imobiliária R$ 450.000",
    administradora: "Porto Seguro",
    categoria: "imobiliario",
    valorCredito: 450_000,
    valorEntrada: 125_000,
    prazoRestanteMeses: 172,
    valorParcelaMensal: 2420,
    descricao: "Ideal para aquisição de casa em Tangará da Serra. Liberação imediata para faturamento.",
    status: "disponivel",
  },
  {
    id: "cota-2",
    titulo: "Cota Contemplada Imobiliária R$ 680.000",
    administradora: "Rodobens",
    categoria: "imobiliario",
    valorCredito: 680_000,
    valorEntrada: 198_000,
    prazoRestanteMeses: 185,
    valorParcelaMensal: 3640,
    descricao: "Contemplada por lance livre. Permite uso para compra, construção ou reforma.",
    status: "disponivel",
  },
  {
    id: "cota-3",
    titulo: "Cota Veicular Pesado / Agrícola R$ 850.000",
    administradora: "Randon / Rodobens",
    categoria: "pesados_agro",
    valorCredito: 850_000,
    valorEntrada: 240_000,
    prazoRestanteMeses: 98,
    valorParcelaMensal: 7450,
    descricao: "Apta para tratores, colheitadeiras e caminhões graneleiros na região do Médio-Norte MT.",
    status: "disponivel",
  },
  {
    id: "cota-4",
    titulo: "Cota Automóveis & Pick-up R$ 180.000",
    administradora: "Caixa Consórcios",
    categoria: "veiculo_leve",
    valorCredito: 180_000,
    valorEntrada: 52_000,
    prazoRestanteMeses: 64,
    valorParcelaMensal: 2310,
    descricao: "Pronta para faturamento de caminhonetes Hilux, Ranger ou veículos seminovos.",
    status: "disponivel",
  },
];

interface ConsorciosCliente360Props {
  clienteId: string;
  nome: string;
  cpf: string | null;
  telefone?: string | null;
  email?: string | null;
  rendaCentavos?: number;
}

export default function ConsorciosCliente360({
  clienteId: _clienteId,
  nome,
  cpf,
  telefone,
  email: _email,
  rendaCentavos = 1200000,
}: ConsorciosCliente360Props) {
  const [categoria, setCategoria] = useState<CategoriaConsorcio>("imobiliario");
  const [valorCredito, setValorCredito] = useState<number>(500_000);
  const [adminSugerida, setAdminSugerida] = useState<AdministradoraConsorcio>("porto_seguro");
  const [prazoMeses, setPrazoMeses] = useState<number>(200);
  const [modalidade, setModalidade] = useState<"integral" | "reduzida_70" | "reduzida_50">("reduzida_70");
  const [usarLanceEmbutido, setUsarLanceEmbutido] = useState<boolean>(true);
  const [msgSucesso, setMsgSucesso] = useState<string>("");

  // Simulação instantânea via motor BACEN
  const simulacao = useMemo(() => {
    return calcularSimulacaoConsorcio({
      categoria,
      valorCredito,
      prazoMeses,
      administradoraSugerida: adminSugerida,
      modalidadeParcela: modalidade,
    });
  }, [categoria, valorCredito, prazoMeses, adminSugerida, modalidade]);

  const nomeAdmin = TABELAS_ADMINISTRADORAS[adminSugerida]?.nome ?? "Consórcio Homologado";

  // Cotas contempladas filtradas pela categoria
  const cotasDisponiveis = useMemo(() => {
    return COTAS_EXEMPLO.filter((c: CotaContempladaExemplo) => c.status === "disponivel" && c.categoria === categoria);
  }, [categoria]);

  // Envio de proposta comercial pelo WhatsApp
  const handleEnviarWhatsApp = (cotaTitulo?: string, cotaValor?: number) => {
    const telLimpo = (telefone || "").replace(/\D/g, "");
    const telDestino = telLimpo.length >= 10 ? `55${telLimpo}` : "5565999990000";

    let texto = `Olá *${nome}*! Segue a proposta personalizada de planejamento financeiro através da *Gama Patrimonial / Domus*:\n\n`;

    if (cotaTitulo && cotaValor) {
      texto += `⭐ *OPORTUNIDADE - COTA CONTEMPLADA*: ${cotaTitulo}\n`;
      texto += `• Crédito Liberado Imediato: *${reais(cotaValor)}*\n`;
      texto += `• Modalidade sem juros bancários regulada pelo BACEN.\n\n`;
    } else {
      texto += `📋 *PLANO DE CONSÓRCIO ${simulacao.categoria.toUpperCase()}*:\n`;
      texto += `• Crédito Contratado: *${formatarMoeda(simulacao.valorCredito)}*\n`;
      texto += `• Administradora Homologada: *${nomeAdmin}*\n`;
      texto += `• Prazo: *${simulacao.prazoMeses} meses*\n`;
      texto += `• Parcela Mensal Reduzida (70%): *${formatarMoeda(simulacao.parcelaReduzidaMensal || simulacao.parcelaIntegralMensal)}*\n`;
      if (simulacao.lanceEmbutidoMaximo.permite) {
        texto += `• Lance Embutido (30% do crédito): *${formatarMoeda(simulacao.lanceEmbutidoMaximo.valorMaximoLance)}* (acelera a contemplação sem aporte de caixa)\n`;
      }
      texto += `\n💰 *COMPARAÇÃO COM FINANCIAMENTO BANCÁRIO*:\n`;
      texto += `• Economia Real de Juros: *${formatarMoeda(simulacao.comparativoFinanciamento.economiaConsorcioValor)}*\n`;
      texto += `• Custo Total ${simulacao.comparativoFinanciamento.economiaConsorcioPercentual}% menor que na Caixa/Itaú/BB.\n\n`;
    }

    texto += `Fico à sua disposição para darmos andamento na contratação e reserva da cota!`;

    const url = `https://wa.me/${telDestino}?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank");
    setMsgSucesso("Proposta comercial enviada com sucesso para o WhatsApp do cliente!");
    setTimeout(() => setMsgSucesso(""), 4000);
  };

  return (
    <div className="consorcios-c360" style={{ padding: "16px 0" }}>
      {msgSucesso && (
        <div
          style={{
            background: "#dcfce7",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} />
          <span>{msgSucesso}</span>
        </div>
      )}

      {/* Topo Informativo */}
      <div
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #065f46 100%)",
          color: "#ffffff",
          borderRadius: "12px",
          padding: "20px 24px",
          marginBottom: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          boxShadow: "0 4px 12px rgba(6, 78, 59, 0.15)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <ShieldCheck size={20} color="#a7f3d0" />
            <span
              style={{
                fontSize: "11px",
                fontWeight: 800,
                color: "#a7f3d0",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Soluções Financeiras & Consórcios Multissegmentos · BACEN
            </span>
          </div>
          <h3 style={{ margin: "2px 0 6px", fontSize: "1.35rem", fontWeight: 800 }}>
            Planejamento Patrimonial Sem Juros para {nome}
          </h3>
          <p style={{ margin: 0, fontSize: "0.875rem", opacity: 0.9 }}>
            CPF: <strong>{cpf || "Não informado"}</strong> · Telefone: <strong>{telefone || "Não informado"}</strong> ·
            Renda Informada: <strong>{reais(rendaCentavos / 100)}</strong>
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => handleEnviarWhatsApp()}
            style={{
              background: "#22c55e",
              color: "#ffffff",
              border: "none",
              padding: "10px 18px",
              borderRadius: "8px",
              fontWeight: 700,
              fontSize: "0.875rem",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
            }}
          >
            <MessageCircle size={16} /> Enviar Proposta no WhatsApp
          </button>
        </div>
      </div>

      {/* Seletor de Categoria */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        {[
          { id: "imobiliario", rotulo: "Imobiliário (Casas/Aptos/Lotes)", icone: Building2 },
          { id: "veiculo_leve", rotulo: "Veículos & Automóveis", icone: Car },
          { id: "pesados_agro", rotulo: "Pesados & Maquinário Agro", icone: Tractor },
          { id: "servicos", rotulo: "Serviços, Energia Solar & Obras", icone: Wrench },
        ].map((item) => {
          const Icone = item.icone;
          const ativo = categoria === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCategoria(item.id as CategoriaConsorcio);
                if (item.id === "imobiliario") {
                  setValorCredito(500_000);
                  setPrazoMeses(200);
                } else if (item.id === "veiculo_leve") {
                  setValorCredito(120_000);
                  setPrazoMeses(84);
                } else if (item.id === "pesados_agro") {
                  setValorCredito(750_000);
                  setPrazoMeses(120);
                } else {
                  setValorCredito(50_000);
                  setPrazoMeses(48);
                }
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                borderRadius: "8px",
                border: "1px solid",
                borderColor: ativo ? "#059669" : "#cbd5e1",
                background: ativo ? "#ecfdf5" : "#ffffff",
                color: ativo ? "#065f46" : "#475569",
                fontWeight: ativo ? 800 : 600,
                fontSize: "0.875rem",
                cursor: "pointer",
              }}
            >
              <Icone size={16} color={ativo ? "#059669" : "#64748b"} />
              <span>{item.rotulo}</span>
            </button>
          );
        })}
      </div>

      {/* Grid de Configuração do Simulador e Comparativo */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "20px",
          marginBottom: "24px",
        }}
      >
        {/* Card de Configuração */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}
        >
          <h4 style={{ margin: "0 0 16px", fontSize: "1.1rem", fontWeight: 800, color: "#1e293b" }}>
            Configurar Simulação da Proposta
          </h4>

          <div style={{ marginBottom: "14px" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "#475569",
                marginBottom: "6px",
              }}
            >
              Valor da Carta de Crédito Desejada
            </label>
            <input
              type="number"
              min={20_000}
              step={10_000}
              value={valorCredito}
              onChange={(e) => setValorCredito(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "1rem",
                fontWeight: 700,
                color: "#0f172a",
              }}
            />
            <span
              style={{ fontSize: "0.75rem", color: "#059669", fontWeight: 600, marginTop: "4px", display: "block" }}
            >
              {formatarMoeda(valorCredito)}
            </span>
          </div>

          <div style={{ marginBottom: "14px" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "#475569",
                marginBottom: "6px",
              }}
            >
              Administradora Regulada BACEN
            </label>
            <select
              value={adminSugerida}
              onChange={(e) => setAdminSugerida(e.target.value as AdministradoraConsorcio)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "0.875rem",
                fontWeight: 600,
                background: "#fff",
              }}
            >
              {(Object.keys(TABELAS_ADMINISTRADORAS) as AdministradoraConsorcio[]).map((k) => {
                const adm = TABELAS_ADMINISTRADORAS[k];
                return (
                  <option key={k} value={k}>
                    {adm.nome} (Taxa Total {adm.taxaAdmMediaPct}% · Fundo Reserva {adm.fundoReservaPct}%)
                  </option>
                );
              })}
            </select>
          </div>

          <div style={{ marginBottom: "14px" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "#475569",
                marginBottom: "6px",
              }}
            >
              Prazo de Pagamento ({prazoMeses} meses / {Math.round(prazoMeses / 12)} anos)
            </label>
            <select
              value={prazoMeses}
              onChange={(e) => setPrazoMeses(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "0.875rem",
                fontWeight: 600,
                background: "#fff",
              }}
            >
              <option value={60}>60 meses (5 anos)</option>
              <option value={84}>84 meses (7 anos)</option>
              <option value={100}>100 meses (~8 anos)</option>
              <option value={120}>120 meses (10 anos)</option>
              <option value={150}>150 meses (12,5 anos)</option>
              <option value={180}>180 meses (15 anos)</option>
              <option value={200}>200 meses (~16,5 anos)</option>
              <option value={240}>240 meses (20 anos)</option>
            </select>
          </div>

          <div style={{ marginBottom: "14px" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "#475569",
                marginBottom: "6px",
              }}
            >
              Modalidade de Parcela
            </label>
            <div style={{ display: "flex", gap: "6px" }}>
              {[
                { id: "reduzida_70", rotulo: "Reduzida 70%" },
                { id: "reduzida_50", rotulo: "Reduzida 50%" },
                { id: "integral", rotulo: "Integral 100%" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModalidade(m.id as "integral" | "reduzida_70" | "reduzida_50")}
                  style={{
                    flex: 1,
                    padding: "8px",
                    borderRadius: "6px",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    border: "1px solid",
                    borderColor: modalidade === m.id ? "#059669" : "#cbd5e1",
                    background: modalidade === m.id ? "#ecfdf5" : "#f8fafc",
                    color: modalidade === m.id ? "#065f46" : "#475569",
                    cursor: "pointer",
                  }}
                >
                  {m.rotulo}
                </button>
              ))}
            </div>
            <span style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "4px", display: "block" }}>
              {modalidade === "reduzida_70"
                ? "Paga 70% da parcela até a contemplação (ideal para quem paga aluguel)."
                : modalidade === "reduzida_50"
                  ? "Paga metade da parcela até ser contemplado."
                  : "Parcela cheia integral durante todo o plano."}
            </span>
          </div>

          <div>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "#1e293b",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={usarLanceEmbutido}
                onChange={(e) => setUsarLanceEmbutido(e.target.checked)}
                style={{ width: "16px", height: "16px", accentColor: "#059669" }}
              />
              Habilitar Lance Embutido de até 30% ({formatarMoeda(simulacao.lanceEmbutidoMaximo.valorMaximoLance)})
            </label>
            <span style={{ fontSize: "0.72rem", color: "#64748b", marginLeft: "24px", display: "block" }}>
              Permite ofertar até 30% da própria carta no leilão sem precisar desembolsar dinheiro vivo.
            </span>
          </div>
        </div>

        {/* Card de Resultado da Simulação & Comparador com Financiamento */}
        <div
          style={{
            background: "#ffffff",
            border: "2px solid #059669",
            borderRadius: "12px",
            padding: "20px",
            boxShadow: "0 4px 12px rgba(224, 83, 26, 0.08)",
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
                  background: "#dcfce7",
                  color: "#166534",
                  fontSize: "11px",
                  fontWeight: 800,
                  padding: "4px 8px",
                  borderRadius: "6px",
                  textTransform: "uppercase",
                }}
              >
                Taxa de Juros: 0% a.a. (Sem Juros)
              </span>
              <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600 }}>{nomeAdmin}</span>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <span style={{ fontSize: "0.8125rem", color: "#64748b", display: "block" }}>
                Parcela Mensal Planejada:
              </span>
              <strong style={{ fontSize: "2rem", color: "#065f46", fontWeight: 800 }}>
                {formatarMoeda(simulacao.parcelaReduzidaMensal || simulacao.parcelaIntegralMensal)}
              </strong>
              {simulacao.parcelaReduzidaMensal && (
                <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block" }}>
                  Parcela integral pós-contemplação: {formatarMoeda(simulacao.parcelaIntegralMensal)}
                </span>
              )}
            </div>

            {/* Destaque de Economia Real */}
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "8px",
                padding: "14px",
                marginBottom: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                <TrendingDown size={18} color="#16a34a" />
                <strong style={{ fontSize: "0.875rem", color: "#14532d" }}>
                  Economia Real Contra Financiamento Bancário
                </strong>
              </div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#15803d" }}>
                {formatarMoeda(simulacao.comparativoFinanciamento.economiaConsorcioValor)} economizados
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "#166534" }}>
                No consórcio, o custo total é de apenas <strong>{formatarMoeda(simulacao.custoTotalConsorcio)}</strong>{" "}
                contra <strong>{formatarMoeda(simulacao.comparativoFinanciamento.custoTotalFinanciamento)}</strong> nos
                bancos tradicionais (redução de {simulacao.comparativoFinanciamento.economiaConsorcioPercentual}% no
                desembolso total).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleEnviarWhatsApp()}
            style={{
              width: "100%",
              background: "#059669",
              color: "#ffffff",
              border: "none",
              padding: "12px",
              borderRadius: "8px",
              fontWeight: 800,
              fontSize: "0.9375rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            <Send size={16} /> Salvar Simulação na Ficha e Notificar Cliente
          </button>
        </div>
      </div>

      {/* Seção de Cotas Contempladas Recomendadas para o Perfil do Cliente */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "20px",
          marginBottom: "24px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Flame size={20} color="#ea580c" />
              <h4 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: "#0f172a" }}>
                Cotas Contempladas em Negociação para este Perfil
              </h4>
            </div>
            <p style={{ margin: "4px 0 0", fontSize: "0.8125rem", color: "#64748b" }}>
              Crédito liberado imediatamente para faturamento do imóvel sem aguardar sorteio ou lance.
            </p>
          </div>
          <span
            style={{
              background: "#fff7ed",
              color: "#c2410c",
              border: "1px solid #ffedd5",
              fontSize: "12px",
              fontWeight: 700,
              padding: "4px 10px",
              borderRadius: "20px",
            }}
          >
            {cotasDisponiveis.length} Cotas Elegíveis
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "14px",
          }}
        >
          {cotasDisponiveis.map((cota: CotaContempladaExemplo) => (
            <div
              key={cota.id}
              style={{
                background: "#fafaf9",
                border: "1px solid #e7e5e4",
                borderRadius: "10px",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <span
                    style={{
                      background: "#e0e7ff",
                      color: "#3730a3",
                      fontSize: "10px",
                      fontWeight: 800,
                      padding: "2px 6px",
                      borderRadius: "4px",
                      textTransform: "uppercase",
                    }}
                  >
                    {cota.administradora}
                  </span>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#16a34a" }}>Contemplada</span>
                </div>
                <h5 style={{ margin: "4px 0 2px", fontSize: "1rem", fontWeight: 800, color: "#1c1917" }}>
                  {cota.titulo}
                </h5>
                <p style={{ margin: "0 0 10px", fontSize: "0.75rem", color: "#78716c" }}>{cota.descricao}</p>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "12px" }}>
                  <div
                    style={{ background: "#ffffff", padding: "8px", borderRadius: "6px", border: "1px solid #f5f5f4" }}
                  >
                    <span style={{ fontSize: "10px", color: "#a8a29e", display: "block" }}>Crédito Líquido</span>
                    <strong style={{ fontSize: "0.9375rem", color: "#065f46" }}>
                      {formatarMoeda(cota.valorCredito)}
                    </strong>
                  </div>
                  <div
                    style={{ background: "#ffffff", padding: "8px", borderRadius: "6px", border: "1px solid #f5f5f4" }}
                  >
                    <span style={{ fontSize: "10px", color: "#a8a29e", display: "block" }}>Entrada Pedida</span>
                    <strong style={{ fontSize: "0.9375rem", color: "#ea580c" }}>
                      {formatarMoeda(cota.valorEntrada)}
                    </strong>
                  </div>
                </div>

                <div style={{ fontSize: "0.75rem", color: "#57534e", marginBottom: "12px" }}>
                  Saldo: <strong>{cota.prazoRestanteMeses} parcelas</strong> de{" "}
                  <strong>{formatarMoeda(cota.valorParcelaMensal)}</strong> (sem juros)
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleEnviarWhatsApp(cota.titulo, cota.valorCredito)}
                style={{
                  width: "100%",
                  background: "#1c1917",
                  color: "#ffffff",
                  border: "none",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  fontSize: "0.8125rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <MessageCircle size={14} /> Oferecer esta Cota via WhatsApp
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
