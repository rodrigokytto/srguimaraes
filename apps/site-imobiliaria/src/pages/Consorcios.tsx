import {
  Award,
  Calculator,
  CheckCircle2,
  HelpCircle,
  MessageCircle,
  Percent,
  ShieldCheck,
  TrendingDown,
} from "lucide-react";
import { useState } from "react";
import { ComparadorEconomia } from "../components/ComparadorEconomia";
import { SimuladorConsorcio } from "../components/SimuladorConsorcio";
import { VitrineCartasContempladas } from "../components/VitrineCartasContempladas";
import { linkWhatsApp } from "../lib/formato";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

export function Consorcios() {
  const site = useSite();
  const [abaAtiva, setAbaAtiva] = useState<"simulador" | "contempladas" | "comparador">("simulador");

  useSeo({
    titulo: `Consórcios Imobiliários & Cartas Contempladas · ${site.marca.nomeCurto}`,
    descricao:
      "Simule consórcios imobiliários sem juros abusivos em 10 administradoras autorizadas pelo Banco Central ou adquira cartas contempladas para compra imediata.",
  });

  const whats = linkWhatsApp(
    site.contatos.whatsappPlantao,
    `Olá! Gostaria de consultar simulação de consórcio ou cartas contempladas na ${site.marca.nomeCurto}.`,
  );

  return (
    <div
      className="conteudo pagina consorcios-pagina"
      style={{ maxWidth: "1280px", margin: "0 auto", padding: "24px 16px 64px" }}
    >
      {/* Topo / Hero */}
      <header
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #065f46 50%, #047857 100%)",
          color: "#ffffff",
          borderRadius: "16px",
          padding: "36px 28px",
          marginBottom: "32px",
          boxShadow: "0 10px 25px -5px rgba(6, 78, 59, 0.25)",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            background: "rgba(255,255,255,0.15)",
            padding: "4px 12px",
            borderRadius: "999px",
            fontSize: "12px",
            fontWeight: 700,
            marginBottom: "16px",
            textTransform: "uppercase",
            letterSpacing: "0.5px",
          }}
        >
          <ShieldCheck size={16} /> Fiscalizado pelo Banco Central do Brasil · Lei nº 11.795/2008
        </div>
        <h1 style={{ fontSize: "2rem", fontWeight: 800, margin: "0 0 12px", lineHeight: 1.2 }}>
          Consórcios Imobiliários & Cartas Contempladas
        </h1>
        <p style={{ fontSize: "1.05rem", opacity: 0.92, maxWidth: "840px", margin: "0 0 24px", lineHeight: 1.5 }}>
          Conquiste o seu imóvel com parcelas até 65% menores que o financiamento bancário, sem juros abusivos. Simule
          cotas com parcelas reduzidas (50% ou 70%), lance embutido, lance com FGTS ou compre cotas contempladas para
          aquisição imediata.
        </p>

        {/* Badges de destaque */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", fontSize: "13px" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(255,255,255,0.12)",
              padding: "6px 14px",
              borderRadius: "8px",
            }}
          >
            <TrendingDown size={16} color="#6ee7b7" /> Zero Juros (Apenas Taxa de Adm.)
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(255,255,255,0.12)",
              padding: "6px 14px",
              borderRadius: "8px",
            }}
          >
            <Percent size={16} color="#6ee7b7" /> Parcelas Reduzidas até a Contemplação
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(255,255,255,0.12)",
              padding: "6px 14px",
              borderRadius: "8px",
            }}
          >
            <Award size={16} color="#6ee7b7" /> 10 Administradoras Líderes no BACEN
          </span>
        </div>
      </header>

      {/* Navegação entre Abas */}
      <nav
        aria-label="Seções de Consórcio"
        style={{
          display: "flex",
          gap: "8px",
          borderBottom: "2px solid #e2e8f0",
          marginBottom: "28px",
          overflowX: "auto",
        }}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("simulador")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "12px 20px",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            background: "transparent",
            border: "none",
            borderBottom: abaAtiva === "simulador" ? "3px solid #059669" : "3px solid transparent",
            color: abaAtiva === "simulador" ? "#065f46" : "#64748b",
            marginBottom: "-2px",
            whiteSpace: "nowrap",
          }}
        >
          <Calculator size={18} /> Simulador Multi-Administradora
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("contempladas")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "12px 20px",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            background: "transparent",
            border: "none",
            borderBottom: abaAtiva === "contempladas" ? "3px solid #059669" : "3px solid transparent",
            color: abaAtiva === "contempladas" ? "#065f46" : "#64748b",
            marginBottom: "-2px",
            whiteSpace: "nowrap",
          }}
        >
          <Award size={18} /> Cartas Contempladas (Liberação Imediata)
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("comparador")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "12px 20px",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            background: "transparent",
            border: "none",
            borderBottom: abaAtiva === "comparador" ? "3px solid #059669" : "3px solid transparent",
            color: abaAtiva === "comparador" ? "#065f46" : "#64748b",
            marginBottom: "-2px",
            whiteSpace: "nowrap",
          }}
        >
          <TrendingDown size={18} /> Comparativo Consórcio vs Financiamento
        </button>
      </nav>

      {/* Conteúdo Dinâmico da Aba Selecionada */}
      <main>
        {abaAtiva === "simulador" && (
          <section>
            <div style={{ marginBottom: "20px" }}>
              <h2 style={{ fontSize: "1.3rem", fontWeight: 700, color: "#1e293b", margin: "0 0 6px" }}>
                Simulador Inteligente de Consórcio Imobiliário
              </h2>
              <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>
                Selecione o valor do crédito desejado ou digite qualquer quantia. O motor calculará automaticamente as
                parcelas integrais, parcelas reduzidas (50% ou 70%) e a estratégia recomendada de lance.
              </p>
            </div>
            <SimuladorConsorcio />
          </section>
        )}

        {abaAtiva === "contempladas" && (
          <section>
            <div style={{ marginBottom: "20px" }}>
              <h2 style={{ fontSize: "1.3rem", fontWeight: 700, color: "#1e293b", margin: "0 0 6px" }}>
                Vitrine Oficial de Cartas Contempladas
              </h2>
              <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>
                Cotas prontas com crédito liberado para aquisição, quitação ou construção imediata do seu imóvel. Todas
                as cotas passam por auditoria jurídica antes da transferência formal.
              </p>
            </div>
            <VitrineCartasContempladas />
          </section>
        )}

        {abaAtiva === "comparador" && (
          <section>
            <div style={{ marginBottom: "20px" }}>
              <h2 style={{ fontSize: "1.3rem", fontWeight: 700, color: "#1e293b", margin: "0 0 6px" }}>
                A Matemática da Economia Real
              </h2>
              <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>
                Veja por que um consórcio estruturado com estratégia de lance custa menos da metade do juro cobrado pelo
                sistema financeiro bancário tradicional.
              </p>
            </div>
            <ComparadorEconomia />
          </section>
        )}
      </main>

      {/* Seção Educativa e Perguntas Frequentes */}
      <section style={{ marginTop: "48px", borderTop: "1px solid #e2e8f0", paddingTop: "36px" }}>
        <h3
          style={{
            fontSize: "1.25rem",
            fontWeight: 700,
            color: "#1e293b",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <HelpCircle size={20} color="#059669" /> Dúvidas Frequentes sobre Consórcios
        </h3>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
          <article
            style={{ background: "#f8fafc", padding: "18px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
          >
            <h4 style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", margin: "0 0 8px" }}>
              O que é Lance Embutido?
            </h4>
            <p style={{ fontSize: "13px", color: "#475569", margin: 0, lineHeight: 1.5 }}>
              É a possibilidade de utilizar até 30% do próprio valor da carta de crédito para ofertar o lance de
              contemplação. Você não precisa desembolsar dinheiro do bolso para acelerar a contemplação da sua cota.
            </p>
          </article>

          <article
            style={{ background: "#f8fafc", padding: "18px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
          >
            <h4 style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", margin: "0 0 8px" }}>
              Posso usar meu FGTS para contemplar?
            </h4>
            <p style={{ fontSize: "13px", color: "#475569", margin: 0, lineHeight: 1.5 }}>
              Sim! Em consórcios imobiliários residenciais, as regras da Caixa/BACEN permitem utilizar 100% do saldo do
              seu FGTS tanto para ofertar lance quanto para amortizar parcelas restantes após a contemplação.
            </p>
          </article>

          <article
            style={{ background: "#f8fafc", padding: "18px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
          >
            <h4 style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", margin: "0 0 8px" }}>
              Como funcionam as parcelas reduzidas (50% ou 70%)?
            </h4>
            <p style={{ fontSize: "13px", color: "#475569", margin: 0, lineHeight: 1.5 }}>
              Você paga uma parcela mais leve enquanto espera pela contemplação. A diferença não cobrada é diluída nas
              parcelas restantes após você ter o crédito em mãos, facilitando o seu fluxo financeiro mensal.
            </p>
          </article>

          <article
            style={{ background: "#f8fafc", padding: "18px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
          >
            <h4 style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", margin: "0 0 8px" }}>
              Como é feita a transferência de uma Carta Contemplada?
            </h4>
            <p style={{ fontSize: "13px", color: "#475569", margin: 0, lineHeight: 1.5 }}>
              A transferência é feita diretamente pela administradora oficial com anuência contratual e cadastro de
              crédito aprovado. O valor do crédito fica garantido na conta vinculada da administradora para o pagamento
              do imóvel.
            </p>
          </article>
        </div>
      </section>

      {/* Card de Atendimento WhatsApp */}
      {whats && (
        <aside
          style={{
            marginTop: "36px",
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            borderRadius: "14px",
            padding: "24px 28px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "#065f46",
                fontWeight: 800,
                fontSize: "16px",
                marginBottom: "4px",
              }}
            >
              <CheckCircle2 size={18} /> Atendimento com Especialista de Consórcios
            </div>
            <p style={{ color: "#047857", fontSize: "13px", margin: 0 }}>
              Tire dúvidas sobre grupos em andamento, médias históricas de lance e estratégia personalizada para a sua
              renda.
            </p>
          </div>
          <a
            href={whats}
            target="_blank"
            rel="noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "#059669",
              color: "#ffffff",
              padding: "12px 22px",
              borderRadius: "8px",
              fontWeight: 700,
              fontSize: "14px",
              textDecoration: "none",
              boxShadow: "0 4px 12px rgba(5, 150, 105, 0.25)",
            }}
          >
            <MessageCircle size={18} /> Conversar com Especialista no WhatsApp
          </a>
        </aside>
      )}
    </div>
  );
}

export default Consorcios;
