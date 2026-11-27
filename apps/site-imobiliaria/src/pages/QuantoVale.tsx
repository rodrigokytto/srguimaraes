import { BadgeCheck, Calculator, Megaphone, Printer } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ExplicacaoPrecoModelo } from "../components/ExplicacaoPrecoModelo";
import { FormularioPedido } from "../components/FormularioPedido";
import { api, mensagemErro, type Saidas, SITE } from "../lib/api";
import { reais, TIPOS } from "../lib/formato";
import { useCarregar, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

type Avaliacao = Saidas["publico"]["avaliar"];
const TIPOS_AVALIAVEIS = ["casa", "casa_condominio", "sobrado", "apartamento", "terreno"] as const;

/** "Quanto vale meu imóvel?": estimativa na hora pelo m² dos parecidos, e o caminho para anunciar. */
export function QuantoVale() {
  const site = useSite();
  useSeo({
    titulo: `Quanto vale meu imóvel? · ${site.marca.nomeCurto}`,
    descricao: `Estimativa gratuita do valor do seu imóvel em ${site.contatos.cidade}, pelos imóveis parecidos do bairro.`,
  });
  const bairros = useCarregar(
    () => api.imobiliaria.publico.buscar.query({ site: SITE, filtros: { porPagina: 1 } }),
    [],
  );
  const [tipo, setTipo] = useState<(typeof TIPOS_AVALIAVEIS)[number]>("casa");
  const [bairro, setBairro] = useState("");
  const [area, setArea] = useState("");
  const [quartos, setQuartos] = useState("");
  const [r, setR] = useState<Avaliacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [calculando, setCalculando] = useState(false);

  const avaliar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    const m2 = Number(area.replace(/\./g, "").replace(",", "."));
    if (!bairro.trim()) return setErro("Informe o bairro.");
    if (!(m2 >= 20))
      return setErro(tipo === "terreno" ? "Informe a área do terreno em m²." : "Informe a área construída em m².");
    setCalculando(true);
    try {
      setR(
        await api.imobiliaria.publico.avaliar.query({
          site: SITE,
          tipo,
          bairro: bairro.trim(),
          area: m2,
          quartos: quartos ? Number(quartos) : undefined,
        }),
      );
    } catch (er) {
      setErro(mensagemErro(er));
    } finally {
      setCalculando(false);
    }
  };

  const listaBairros = (bairros.dados?.facetas.bairros ?? [])
    .map((b) => b.nome)
    .filter((b) => !/n[aã]o informado/i.test(b));

  return (
    <div className="conteudo pagina dupla">
      <div className="pagina-cabeca">
        <h1>Quanto vale o seu imóvel?</h1>
        <p>
          Estimativa na hora, pelos imóveis parecidos de {site.contatos.cidade}. Sem cadastro: você só deixa o contato
          se quiser que um corretor confirme e anuncie.
        </p>
        <ul className="passos">
          <li>
            <Calculator aria-hidden="true" />
            <span>
              <strong>Comparação pelos anúncios</strong> Com anúncios suficientes, um modelo hedônico pesa área,
              quartos, suítes, vagas, tipo e bairro; com poucos, usamos a mediana do m² dos parecidos.
            </span>
          </li>
          <li>
            <BadgeCheck aria-hidden="true" />
            <span>
              <strong>Faixa honesta</strong> Mostramos o intervalo de preço e quantos imóveis entraram na conta.
            </span>
          </li>
          <li>
            <Megaphone aria-hidden="true" />
            <span>
              <strong>Anuncie quando quiser</strong> Um corretor visita, confirma o preço, fotografa e publica no site e
              nos portais.
            </span>
          </li>
        </ul>
      </div>

      <div className="cartao-formulario">
        <form onSubmit={avaliar} className="formulario-avaliacao">
          <div className="campo">
            <label htmlFor="av-tipo">Tipo</label>
            <select id="av-tipo" value={tipo} onChange={(e) => setTipo(e.target.value as never)}>
              {TIPOS_AVALIAVEIS.map((t) => (
                <option key={t} value={t}>
                  {TIPOS[t] ?? t}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="av-bairro">Bairro</label>
            <input
              id="av-bairro"
              list="av-bairros"
              value={bairro}
              onChange={(e) => setBairro(e.target.value)}
              autoComplete="off"
            />
            <datalist id="av-bairros">
              {listaBairros.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>
          <div className="campos-dupla">
            <div className="campo">
              <label htmlFor="av-area">{tipo === "terreno" ? "Área do terreno (m²)" : "Área construída (m²)"}</label>
              <input id="av-area" inputMode="decimal" value={area} onChange={(e) => setArea(e.target.value)} />
            </div>
            {tipo !== "terreno" && (
              <div className="campo">
                <label htmlFor="av-quartos">Quartos</label>
                <input
                  id="av-quartos"
                  inputMode="numeric"
                  value={quartos}
                  onChange={(e) => setQuartos(e.target.value.replace(/\D/g, "").slice(0, 2))}
                />
              </div>
            )}
          </div>
          {erro && (
            <p className="erro" role="alert">
              {erro}
            </p>
          )}
          <button className="botao botao-largo" type="submit" disabled={calculando}>
            {calculando ? "Calculando…" : "Ver quanto vale"}
          </button>
        </form>

        {r && (
          <div className="resultado-avaliacao" aria-live="polite">
            {r.possivel && r.valorEstimado ? (
              <>
                <span className="rotulo">Valor estimado</span>
                <strong className="valor">{reais(r.valorEstimado)}</strong>
                <span>
                  entre {reais(r.faixa!.min)} e {reais(r.faixa!.max)} · R$ {r.precoM2!.toLocaleString("pt-BR")}/m²
                </span>
                <small>
                  Comparado com {r.amostra} imóveis parecidos{" "}
                  {r.abrangencia === "bairro"
                    ? "do mesmo bairro"
                    : `de ${site.contatos.cidade} (o bairro ainda tem poucos anúncios)`}
                  .
                </small>
                <ExplicacaoPrecoModelo
                  metodo={r.metodo}
                  modelo={
                    r.modelo && r.faixa
                      ? {
                          r2: r.modelo.r2,
                          amostra: r.amostra,
                          faixa80: r.faixa,
                          coeficientes: r.modelo.coeficientes,
                        }
                      : null
                  }
                  observacaoModelo={r.observacaoModelo}
                  aviso={r.aviso}
                />
                {r.comparaveis.length > 0 && (
                  <ul className="comparaveis">
                    {r.comparaveis.map((c) => (
                      <li key={c.codigo}>
                        <Link to={`/imovel/${c.slug}`}>{c.codigo}</Link> · {c.bairro}
                        {c.precoVenda ? ` · ${reais(c.precoVenda)}` : ""}
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  className="botao botao-contorno"
                  onClick={() => window.print()}
                  style={{
                    marginTop: "12px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 16px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  <Printer size={16} /> Imprimir estimativa (PDF)
                </button>
              </>
            ) : (
              <>
                <p>{r.motivo}</p>
                {r.observacaoModelo && <p className="nota">{r.observacaoModelo}</p>}
                <p className="aviso-preco" role="note">
                  {r.aviso}
                </p>
              </>
            )}
            <h2>Quer anunciar com a {site.marca.nomeCurto}?</h2>
            <FormularioPedido
              tipo="anunciar"
              rotuloEnvio="Quero que um corretor avalie e anuncie"
              mensagemPadrao={
                r.valorEstimado ? `Fiz a estimativa no site: ${reais(r.valorEstimado)} (${area} m², ${bairro}).` : ""
              }
              extra={() => ({
                anuncio: {
                  tipo,
                  finalidade: "venda",
                  bairro: bairro.trim(),
                  valorPretendido: r.valorEstimado ?? undefined,
                },
              })}
            />
          </div>
        )}
      </div>
    </div>
  );
}
