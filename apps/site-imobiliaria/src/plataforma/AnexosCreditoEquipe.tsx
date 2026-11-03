import { useState } from "react";
import { Link } from "react-router-dom";
import { requisicao } from "../portal/api";

type Dados = {
  documentos: {
    id: string;
    tipo: string;
    estado: string;
    antivirus: string;
    aptoUsoDecisivo: boolean;
    atualizadoEm: string;
  }[];
  extrator: boolean;
  antivirus: boolean;
};
export function AnexosCreditoEquipe({ dossie }: { dossie: string }) {
  const [dados, setDados] = useState<Dados | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  async function carregar() {
    setOcupado(true);
    setErro("");
    try {
      setDados(await requisicao<Dados>(`/credito/${encodeURIComponent(dossie)}/anexos`, undefined, true));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível consultar os anexos.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section className="portal-anexos-credito" aria-label="Anexos privados do processo">
      <h3>Anexos privados do processo</h3>
      <p>
        Consulte os arquivos recebidos no canal do cliente e abra a conferência na central. O upload não marca a
        documentação como concluída na mesa de crédito.
      </p>
      <button type="button" className="portal-botao secundario" disabled={ocupado} onClick={carregar}>
        {ocupado ? "Consultando…" : "Consultar anexos do cliente"}
      </button>
      {erro && <p role="alert">{erro}</p>}
      {dados && (
        <>
          {!dados.antivirus && <p>Antivírus indisponível: aprovação para uso decisivo bloqueada.</p>}
          {!dados.extrator && <p>Leitura automática não configurada; confira os campos na central.</p>}
          {!dados.documentos.length && <p>Nenhum anexo deste processo.</p>}
          <ul>
            {dados.documentos.map((doc) => (
              <li key={doc.id}>
                <strong>{doc.tipo.replaceAll("_", " ")}</strong> ·{" "}
                {doc.aptoUsoDecisivo ? "Conferido para uso decisivo" : "Conferência pendente"} · Estado: {doc.estado} ·
                Antivírus: {doc.antivirus} · {new Date(doc.atualizadoEm).toLocaleString("pt-BR")}{" "}
                <Link to={`/plataforma/documentos?documento=${encodeURIComponent(doc.id)}`}>
                  Abrir conferência do documento
                </Link>
              </li>
            ))}
          </ul>
          <p>
            Confira todas as versões, pessoas e exigências do produto. Registre a evidência no item correspondente da
            mesa após concluir a revisão; aprovação documental não é concessão bancária.
          </p>
        </>
      )}
    </section>
  );
}
