import { Clock, ShieldCheck } from "lucide-react";
import { dia, type PainelCliente } from "./api";

type Props = Partial<Pick<PainelCliente, "contratos" | "documentos">>;

function dataExibida(valor: unknown): string | null {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(valor)) return null;
  if (Number.isNaN(Date.parse(valor))) return null;
  return dia(valor);
}

export function PainelContratosCliente({ contratos, documentos }: Props) {
  const contratosDisponiveis = Array.isArray(contratos) ? contratos.filter((c) => typeof c?.id === "string") : [];
  const documentosDisponiveis = Array.isArray(documentos) ? documentos.filter((d) => typeof d?.id === "string") : [];

  return (
    <section className="portal-card">
      <h2>Seus contratos e documentos</h2>
      <p>Consulte os contratos e PDFs disponibilizados pela equipe.</p>
      {contratosDisponiveis.map((contrato) => {
        const inicio = dataExibida(contrato.inicio);
        const fim = dataExibida(contrato.fim);
        const referencia = typeof contrato.referencia === "string" ? contrato.referencia : "";
        const titulo = typeof contrato.titulo === "string" && contrato.titulo ? contrato.titulo : "Contrato";
        return (
          <details className="portal-documento" key={contrato.id}>
            <summary>{referencia ? `${referencia} · ${titulo}` : titulo}</summary>
            {(inicio || fim) && (
              <p>{[inicio && `Início ${inicio}`, fim && `Término ${fim}`].filter(Boolean).join(" · ")}</p>
            )}
            {typeof contrato.texto === "string" && contrato.texto && <pre>{contrato.texto}</pre>}
          </details>
        );
      })}
      {documentosDisponiveis.length > 0 && <h3>Documentos PDF</h3>}
      {documentosDisponiveis.map((documento) => {
        const criadoEm = dataExibida(documento.criadoEm);
        const tamanho = Number.isFinite(documento.tamanho) ? `${Math.ceil(documento.tamanho / 1024)} KB` : null;
        return (
          <article key={documento.id} className="portal-documento">
            <strong>{typeof documento.nome === "string" && documento.nome ? documento.nome : "Documento PDF"}</strong>
            {(criadoEm || tamanho) && (
              <p>{[criadoEm && `Publicado em ${criadoEm}`, tamanho].filter(Boolean).join(" · ")}</p>
            )}
            <a className="portal-botao secundario" href={`/api/cliente/documentos/${encodeURIComponent(documento.id)}`}>
              Baixar PDF
            </a>
          </article>
        );
      })}
      {!contratosDisponiveis.length && !documentosDisponiveis.length && (
        <p role="status">Nenhum contrato ou documento disponibilizado.</p>
      )}

      {/* Seção Informativa de Garantias Homologadas (prop-019) */}
      <div
        style={{
          marginTop: "24px",
          padding: "18px 20px",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
          <ShieldCheck size={20} color="#0080A9" />
          <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
            Garantias Locatícias Oficiais (Diretriz Homologada)
          </h4>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "12px",
            fontSize: "13px",
            color: "#334155",
          }}
        >
          <div style={{ background: "#ffffff", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <strong style={{ color: "#0080A9" }}>CredPago Digital</strong>
            <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#64748b" }}>
              Sem fiador e sem burocracia via limite de cartão de crédito. Aprovação em minutos.
            </p>
          </div>
          <div style={{ background: "#ffffff", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <strong style={{ color: "#0080A9" }}>Caução Depósito</strong>
            <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#64748b" }}>
              Equivalente a até 3 aluguéis depositados em conta vinculada remunerada, resgatável ao término.
            </p>
          </div>
          <div style={{ background: "#ffffff", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <strong style={{ color: "#0080A9" }}>Fiador Tradicional</strong>
            <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#64748b" }}>
              Pessoa física com renda comprovada (3× valor da locação) e imóvel escriturado em Mato Grosso.
            </p>
          </div>
        </div>
      </div>

      {/* Seção Procedimento Preventivo de Rescisão / Desocupação (prop-021) */}
      <div
        style={{
          marginTop: "16px",
          padding: "18px 20px",
          background: "linear-gradient(135deg, #fffbeb 0%, #ffffff 100%)",
          border: "1px solid #fde68a",
          borderRadius: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
          <Clock size={20} color="#b45309" />
          <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "#92400e" }}>
            Procedimento Preventivo de Encerramento e Desocupação (Lei 8.245/91)
          </h4>
        </div>
        <p style={{ margin: "0 0 10px", fontSize: "13px", color: "#78350f" }}>
          Para encerramento contratual e entrega de chaves com total segurança jurídica, siga as etapas obrigatórias:
        </p>
        <ol style={{ margin: 0, paddingLeft: "20px", fontSize: "12px", color: "#78350f", lineHeight: "1.6" }}>
          <li>
            <strong>Aviso Prévio de 30 dias:</strong> Notifique a imobiliária por escrito na aba Atendimento ou pelo
            WhatsApp oficial.
          </li>
          <li>
            <strong>Quitação SAMAE / SÁE Tangará da Serra:</strong> Apresentar certidão de quitação e histórico de
            consumo final de água.
          </li>
          <li>
            <strong>Quitação Energisa Mato Grosso:</strong> Solicitar desligamento ou transferência de titularidade com
            certidão negativa de débitos.
          </li>
          <li>
            <strong>Autovistoria Final de Saída:</strong> Registrar as fotos e checklist do imóvel para confronto com o
            laudo pericial de entrada.
          </li>
          <li>
            <strong>Termo de Entrega de Chaves:</strong> Devolução presencial na imobiliária mediante recibo formal de
            quitação.
          </li>
        </ol>
      </div>
    </section>
  );
}
