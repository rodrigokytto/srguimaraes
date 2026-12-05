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
    </section>
  );
}
