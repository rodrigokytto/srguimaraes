import { Camera, FileCheck2, Megaphone } from "lucide-react";
import { useState } from "react";
import { FormularioPedido } from "../components/FormularioPedido";
import { TIPOS } from "../lib/formato";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

export function Anunciar() {
  const site = useSite();
  const ehGuimaraes = ehGuimaraesConstrutora(site);
  useSeo({
    titulo: `${ehGuimaraes ? "Venda seu imóvel ou terreno" : "Anuncie seu imóvel"} · ${site.marca.nomeCurto}`,
    descricao: ehGuimaraes
      ? "Venda seu imóvel ou construa com a Guimarães Construtora. Avaliação técnica, assessoria jurídica e segurança."
      : "Venda ou alugue seu imóvel com avaliação gratuita, fotos e anúncio nos principais portais.",
  });
  const [tipo, setTipo] = useState("casa");
  const [fin, setFin] = useState<"venda" | "aluguel">("venda");
  const [bairro, setBairro] = useState("");
  const [valor, setValor] = useState("");
  return (
    <div className="conteudo pagina dupla">
      <div className="pagina-cabeca">
        <h1>
          {ehGuimaraes
            ? `Venda seu imóvel com a ${site.marca.nomeCurto}`
            : `Venda ou alugue seu imóvel com a ${site.marca.nomeCurto}`}
        </h1>
        <p>Conte o básico sobre o imóvel. Marcamos uma visita de avaliação sem custo e cuidamos do resto.</p>
        <ul className="passos">
          <li>
            <Camera aria-hidden="true" />
            <span>
              <strong>Avaliação e fotos</strong> Um corretor visita, sugere o preço com base nos negócios da região e
              faz as fotos.
            </span>
          </li>
          <li>
            <Megaphone aria-hidden="true" />
            <span>
              <strong>Anúncio em todo lugar</strong> Seu imóvel entra no nosso site e nos portais ZAP, Viva Real e OLX.
            </span>
          </li>
          <li>
            <FileCheck2 aria-hidden="true" />
            <span>
              <strong>Negócio seguro</strong>{" "}
              {ehGuimaraes
                ? "Analisamos propostas de compra, cuidamos da engenharia, do contrato e de toda a segurança jurídica."
                : "Analisamos o comprador ou inquilino, cuidamos do contrato, da vistoria e da documentação."}
            </span>
          </li>
        </ul>
      </div>
      <div className="cartao-formulario">
        <FormularioPedido
          tipo="anunciar"
          extra={() =>
            bairro.trim().length < 2
              ? "Informe o bairro do imóvel."
              : {
                  anuncio: {
                    tipo: tipo as never,
                    finalidade: fin,
                    bairro: bairro.trim(),
                    valorPretendido: Number(valor) || undefined,
                  },
                }
          }
        >
          <div className="alternar" role="radiogroup" aria-label="Quero">
            {/* biome-ignore lint/a11y/useSemanticElements: alternador estilizado de finalidade */}
            <button
              type="button"
              role="radio"
              aria-checked={fin === "venda"}
              className={fin === "venda" ? "ativo" : ""}
              onClick={() => setFin("venda")}
            >
              Quero vender
            </button>
            {!ehGuimaraes && (
              /* biome-ignore lint/a11y/useSemanticElements: alternador estilizado de finalidade */
              <button
                type="button"
                role="radio"
                aria-checked={fin === "aluguel"}
                className={fin === "aluguel" ? "ativo" : ""}
                onClick={() => setFin("aluguel")}
              >
                Quero alugar
              </button>
            )}
          </div>
          <div className="campos-dupla">
            <div className="campo">
              <label htmlFor="an-tipo">Tipo</label>
              <select id="an-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                {Object.entries(TIPOS).map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="an-bairro">Bairro</label>
              <input id="an-bairro" value={bairro} onChange={(e) => setBairro(e.target.value)} />
            </div>
          </div>
          <div className="campo">
            <label htmlFor="an-valor">Quanto você imagina pedir? (opcional)</label>
            <input
              id="an-valor"
              type="number"
              inputMode="numeric"
              min={0}
              placeholder="R$"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
            />
          </div>
        </FormularioPedido>
      </div>
    </div>
  );
}
