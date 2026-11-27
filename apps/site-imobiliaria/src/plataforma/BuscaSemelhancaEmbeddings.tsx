import { useState } from "react";
import { chamar, moeda } from "./operacao/api";
import "./operacao/operacao.css";
import { RedigirMinutaImobiliaria } from "./RedigirMinutaImobiliaria";

/**
 * Busca por semelhança e conferência de minuta.
 * - Busca: vetores do modelo de embeddings da plataforma (bge-m3) comparados por cosseno; sem o serviço,
 *   a tela informa que usou filtros ampliados.
 * - Minuta: redação pelo modelo de contrato (com ajustes da IA quando configurada) e guardrails jurídicos.
 */

interface Item {
  codigo: string;
  titulo: string;
  bairro: string;
  tipo: string;
  quartos: number;
  valorVenda?: number;
  similaridadeCosine?: number;
}
export function BuscaSemelhancaEmbeddings() {
  const [busca, setBusca] = useState({ textoLivre: "", bairro: "", tipo: "", orcamentoMax: "", quartosMin: "" });
  const [res, setRes] = useState<{ embeddingsAtivo: boolean; motor: string; itens: Item[] } | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const buscar = async () => {
    const r = await chamar<{ embeddingsAtivo: boolean; motor: string; itens: Item[] }>(
      "/api/imoveis/busca-semelhanca",
      {
        corpo: {
          textoLivre: busca.textoLivre,
          ...(busca.bairro ? { bairro: busca.bairro } : {}),
          ...(busca.tipo ? { tipo: busca.tipo } : {}),
          ...(busca.orcamentoMax ? { orcamentoMax: Number(busca.orcamentoMax) } : {}),
          ...(busca.quartosMin ? { quartosMin: Number(busca.quartosMin) } : {}),
        },
      },
    );
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setRes(r.dados);
  };

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Busca por semelhança e conferência de minuta</h1>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}

      <section className="op-cartao">
        <h2>Quando o filtro acha pouco</h2>
        <form
          className="op-form"
          onSubmit={(e) => {
            e.preventDefault();
            void buscar();
          }}
        >
          <label className="op-inteiro">
            O que o cliente procura
            <input
              required
              value={busca.textoLivre}
              placeholder="Ex.: casa térrea com quintal grande e piscina perto de escola"
              onChange={(e) => setBusca({ ...busca, textoLivre: e.target.value })}
            />
          </label>
          <label>
            Bairro
            <input value={busca.bairro} onChange={(e) => setBusca({ ...busca, bairro: e.target.value })} />
          </label>
          <label>
            Tipo
            <select value={busca.tipo} onChange={(e) => setBusca({ ...busca, tipo: e.target.value })}>
              <option value="">Qualquer</option>
              {["casa", "apartamento", "sobrado", "terreno", "chacara", "sala_comercial"].map((t) => (
                <option key={t} value={t}>
                  {t.replace("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label>
            Orçamento máximo (R$)
            <input
              inputMode="numeric"
              value={busca.orcamentoMax}
              onChange={(e) => setBusca({ ...busca, orcamentoMax: e.target.value })}
            />
          </label>
          <label>
            Quartos (mínimo)
            <input
              type="number"
              min={0}
              value={busca.quartosMin}
              onChange={(e) => setBusca({ ...busca, quartosMin: e.target.value })}
            />
          </label>
          <div className="op-acoes">
            <button type="submit" className="op-botao">
              Buscar
            </button>
          </div>
        </form>
        {res && (
          <>
            <div className={`op-aviso ${res.embeddingsAtivo ? "ok" : "info"}`}>Motor: {res.motor}</div>
            {res.itens.length === 0 ? (
              <div className="op-vazio">Nenhum imóvel encontrado.</div>
            ) : (
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Imóvel</th>
                    <th>Bairro</th>
                    <th className="op-num">Quartos</th>
                    <th className="op-num">Valor</th>
                    {res.embeddingsAtivo && <th className="op-num">Semelhança</th>}
                  </tr>
                </thead>
                <tbody>
                  {res.itens.map((i) => (
                    <tr key={i.codigo}>
                      <td>
                        {i.codigo} — {i.titulo}
                      </td>
                      <td>{i.bairro}</td>
                      <td className="op-num">{i.quartos}</td>
                      <td className="op-num">{moeda(i.valorVenda)}</td>
                      {res.embeddingsAtivo && <td className="op-num">{i.similaridadeCosine?.toFixed(3)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </section>

      <RedigirMinutaImobiliaria />
    </div>
  );
}

export default BuscaSemelhancaEmbeddings;
