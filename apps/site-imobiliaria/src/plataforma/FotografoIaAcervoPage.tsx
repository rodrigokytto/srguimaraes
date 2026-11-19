import { useEffect, useState } from "react";
import { arquivoParaBase64, chamar } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Agente Fotógrafo: avalia as fotos pelo modelo de visão configurado (nota, ambiente, problemas e capa).
 * Sem modelo configurado, a tela diz isso. O tratamento da imagem é feito no editor de fotos do anúncio.
 */

interface StatusFotos {
  ativo: boolean;
  modelo: string | null;
  motivo: string | null;
}
interface Avaliacao {
  id: string;
  erro?: string;
  ambienteDetectado?: string;
  scoreQualidade?: number;
  metricas?: { iluminacao: number; nitidez: number; enquadramentoHorizontal: number };
  problemas?: string[];
  recomendadaComoCapa?: boolean;
}

export function FotografoIaAcervoPage() {
  const [status, setStatus] = useState<StatusFotos | null>(null);
  const [codigo, setCodigo] = useState("");
  const [fotos, setFotos] = useState<File[]>([]);
  const [resultado, setResultado] = useState<{ capa: string | null; itens: Avaliacao[]; modelo: string } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    void chamar<StatusFotos>("/api/imoveis/fotos-ia/status").then((r) => (r.ok ? setStatus(r.dados) : setErro(r.erro)));
  }, []);

  const analisar = async () => {
    setOcupado(true);
    const corpo = {
      imovelCodigo: codigo || undefined,
      fotos: await Promise.all(
        fotos.slice(0, 12).map(async (f) => ({
          id: f.name.slice(0, 80),
          imagemBase64: await arquivoParaBase64(f),
          mime: f.type || "image/jpeg",
        })),
      ),
    };
    const r = await chamar<{ fotoCapaRecomendadaId: string | null; fotosAnalisadas: Avaliacao[]; modelo: string }>(
      "/api/imoveis/fotos-ia/analisar-melhorar",
      { corpo },
    );
    setOcupado(false);
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setResultado({ capa: r.dados.fotoCapaRecomendadaId, itens: r.dados.fotosAnalisadas, modelo: r.dados.modelo });
  };

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Agente Fotógrafo</h1>
          <p>
            Nota de iluminação, nitidez e enquadramento, problemas visíveis e sugestão de capa, pelo modelo de visão.
          </p>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {status && !status.ativo && <div className="op-aviso info">{status.motivo}</div>}
      {status?.ativo && (
        <section className="op-cartao">
          <div className="op-vazio">Modelo: {status.modelo}</div>
          <div className="op-form">
            <label>
              Código do imóvel (opcional)
              <input value={codigo} onChange={(e) => setCodigo(e.target.value)} />
            </label>
            <label>
              Fotos (até 12)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => setFotos(Array.from(e.target.files ?? []))}
              />
            </label>
            <div className="op-acoes">
              <button
                type="button"
                className="op-botao"
                disabled={fotos.length === 0 || ocupado}
                onClick={() => void analisar()}
              >
                {ocupado ? "Avaliando…" : "Avaliar fotos"}
              </button>
            </div>
          </div>
        </section>
      )}
      {resultado && (
        <section className="op-cartao">
          <h2>Avaliação</h2>
          <table className="op-tabela">
            <thead>
              <tr>
                <th>Foto</th>
                <th>Ambiente</th>
                <th className="op-num">Nota</th>
                <th>Problemas</th>
                <th>Capa</th>
              </tr>
            </thead>
            <tbody>
              {resultado.itens.map((a) => (
                <tr key={a.id}>
                  <td>{a.id}</td>
                  {a.erro ? (
                    <td colSpan={4}>{a.erro}</td>
                  ) : (
                    <>
                      <td>{a.ambienteDetectado}</td>
                      <td className="op-num">{a.scoreQualidade}</td>
                      <td>{a.problemas?.join("; ") || "—"}</td>
                      <td>
                        {resultado.capa === a.id ? (
                          <span className="op-selo bom">Sugerida</span>
                        ) : a.recomendadaComoCapa ? (
                          "Boa opção"
                        ) : (
                          "—"
                        )}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

export default FotografoIaAcervoPage;
