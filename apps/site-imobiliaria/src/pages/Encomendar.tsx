import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FormularioPedido } from "../components/FormularioPedido";
import { filtrosDaUrl } from "../lib/filtrosUrl";
import { reaisCurto, TIPOS } from "../lib/formato";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

const GRUPOS = [
  { valor: "casa,casa_condominio,sobrado", texto: "Casa ou sobrado" },
  { valor: "apartamento,kitnet", texto: "Apartamento" },
  { valor: "terreno", texto: "Terreno" },
  { valor: "chacara,sitio,fazenda", texto: "Área rural" },
  { valor: "sala_comercial,barracao,predio_comercial", texto: "Comercial" },
];

export function Encomendar() {
  const site = useSite();
  useSeo({
    titulo: `Encomende seu imóvel · ${site.marca.nomeCurto}`,
    descricao: "Diga o imóvel que você procura e receba um aviso quando ele entrar.",
  });
  const [params] = useSearchParams();
  const inicial = useMemo(() => filtrosDaUrl(params), [params]);
  const [fin, setFin] = useState<"venda" | "aluguel">(inicial.finalidade ?? "venda");
  const [grupo, setGrupo] = useState(
    GRUPOS.find((g) => inicial.tipos?.length && g.valor.split(",").includes(inicial.tipos[0]!))?.valor ??
      GRUPOS[0]!.valor,
  );
  const [bairros, setBairros] = useState(inicial.bairros?.join(", ") ?? "");
  const [teto, setTeto] = useState(inicial.precoMax ? String(inicial.precoMax) : "");
  const [quartos, setQuartos] = useState(inicial.quartosMin ?? 0);

  const resumo = `${fin === "venda" ? "Comprar" : "Alugar"} ${GRUPOS.find((g) => g.valor === grupo)?.texto.toLowerCase()}${bairros ? ` em ${bairros}` : ""}${teto ? `, até ${reaisCurto(Number(teto))}` : ""}${quartos ? `, ${quartos}+ quartos` : ""}`;

  return (
    <div className="conteudo pagina dupla">
      <div className="pagina-cabeca">
        <h1>Conte o imóvel que você procura</h1>
        <p>
          Quando entrar um imóvel com esse perfil — muitas vezes antes de ir para o site — a equipe da{" "}
          {site.marca.nomeCurto} avisa você pelo WhatsApp.
        </p>
        <p className="resumo-encomenda">{resumo}</p>
      </div>
      <div className="cartao-formulario">
        <FormularioPedido
          tipo="encomenda"
          mensagemPadrao=""
          extra={() => ({
            encomenda: {
              finalidade: fin,
              tipos: grupo.split(",") as never,
              bairros: bairros
                ? bairros
                    .split(",")
                    .map((b) => b.trim())
                    .filter(Boolean)
                : undefined,
              precoMax: Number(teto) || undefined,
              quartosMin: quartos || undefined,
            },
            mensagem: resumo,
          })}
          pedirMensagem={false}
        >
          <div className="alternar" role="radiogroup" aria-label="Quero">
            <button
              type="button"
              role="radio"
              aria-checked={fin === "venda"}
              className={fin === "venda" ? "ativo" : ""}
              onClick={() => setFin("venda")}
            >
              Comprar
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={fin === "aluguel"}
              className={fin === "aluguel" ? "ativo" : ""}
              onClick={() => setFin("aluguel")}
            >
              Alugar
            </button>
          </div>
          <div className="campo">
            <label htmlFor="en-tipo">Tipo</label>
            <select id="en-tipo" value={grupo} onChange={(e) => setGrupo(e.target.value)}>
              {GRUPOS.map((g) => (
                <option key={g.valor} value={g.valor}>
                  {g.texto}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="en-bairros">Bairros de preferência (separe por vírgula)</label>
            <input
              id="en-bairros"
              value={bairros}
              onChange={(e) => setBairros(e.target.value)}
              placeholder="Qualquer bairro"
            />
          </div>
          <div className="campos-dupla">
            <div className="campo">
              <label htmlFor="en-teto">Valor máximo (R$)</label>
              <input
                id="en-teto"
                type="number"
                inputMode="numeric"
                min={0}
                value={teto}
                onChange={(e) => setTeto(e.target.value)}
              />
            </div>
            <div className="campo">
              <label htmlFor="en-quartos">Quartos</label>
              <select id="en-quartos" value={quartos} onChange={(e) => setQuartos(Number(e.target.value))}>
                <option value={0}>Tanto faz</option>
                {[1, 2, 3, 4].map((q) => (
                  <option key={q} value={q}>
                    {q} ou mais
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="nota">
            Tipos incluídos:{" "}
            {grupo
              .split(",")
              .map((t) => TIPOS[t])
              .join(", ")}
            .
          </p>
        </FormularioPedido>
      </div>
    </div>
  );
}
