/**
 * Tour 360° com planta (E3), lado da equipe: envia fotos equirretangulares e a planta (bucket privado), posiciona
 * cada cômodo sobre a planta, cria pontos de navegação na direção em que o visualizador está olhando e acompanha
 * as visualizações do tour no funil do imóvel.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { ComodoTour, PontoTour, VisualizadorPannellum } from "../../components/tour360/pannellum";
import { VisualizadorTour } from "../../components/tour360/VisualizadorTour";
import { lerTokenPainel } from "../../lib/api";
import { chamar } from "../operacao/api";
import { lerBase64, useAviso } from "./comum";

interface LinhaImovel {
  codigo: string;
  titulo: string;
  status: string;
  fotos360: number;
  comodos: number;
  temPlanta: boolean;
  funil: {
    visualizacoesTour: number;
    visualizacoesTour30d: number;
    pedidos: number;
    visitas: number;
    propostas: number;
  };
}
interface Arquivo {
  id: string;
  nomeArquivo: string;
  largura: number;
  altura: number;
  sha256: string;
}
interface Tour {
  codigo: string;
  planta: Arquivo | null;
  fotos: Arquivo[];
  comodos: ComodoTour[];
  pontos: PontoTour[];
  comodoInicial: string | null;
}

/** Baixa os arquivos do tour com a sessão e devolve URLs locais (o visualizador não manda o cabeçalho de login). */
async function urlsLocais(codigo: string, ids: string[]): Promise<Record<string, string>> {
  const token = lerTokenPainel();
  const pares = await Promise.all(
    ids.map(async (id) => {
      const r = await fetch(
        `/api/imobiliaria/tour360/${encodeURIComponent(codigo)}/arquivos/${encodeURIComponent(id)}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      );
      return r.ok ? ([id, URL.createObjectURL(await r.blob())] as const) : null;
    }),
  );
  return Object.fromEntries(pares.filter((p): p is readonly [string, string] => p !== null));
}

export default function Tour360() {
  const { setAviso, caixa } = useAviso();
  const [lista, setLista] = useState<LinhaImovel[] | null>(null);
  const [armazenamento, setArmazenamento] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [tour, setTour] = useState<Tour | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [destino, setDestino] = useState("");
  const [nomeComodo, setNomeComodo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const visualizador = useRef<VisualizadorPannellum | null>(null);

  const carregarLista = useCallback(async () => {
    const r = await chamar<{ armazenamento: string | null; imoveis: LinhaImovel[] }>("/api/imobiliaria/tour360");
    if (r.ok) {
      setLista(r.dados.imoveis);
      setArmazenamento(r.dados.armazenamento);
    } else setAviso({ tipo: "erro", texto: r.erro });
  }, [setAviso]);
  useEffect(() => {
    carregarLista();
  }, [carregarLista]);

  const abrir = useCallback(
    async (c: string) => {
      setCodigo(c);
      const r = await chamar<{ tour: Tour }>(`/api/imobiliaria/tour360/${encodeURIComponent(c)}`);
      if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
      setTour(r.dados.tour);
      const ids = [...r.dados.tour.fotos.map((f) => f.id), ...(r.dados.tour.planta ? [r.dados.tour.planta.id] : [])];
      setUrls(await urlsLocais(c, ids));
    },
    [setAviso],
  );

  const enviar = async (arquivo: File | undefined, tipo: "fotos" | "planta") => {
    if (!arquivo || !codigo) return;
    const mime = arquivo.type === "image/png" ? "image/png" : "image/jpeg";
    setEnviando(true);
    try {
      const r = await chamar<{ tour: Tour }>(`/api/imobiliaria/tour360/${encodeURIComponent(codigo)}/${tipo}`, {
        corpo: {
          nomeArquivo: arquivo.name,
          mime,
          arquivoBase64: await lerBase64(arquivo),
          ...(tipo === "fotos" && nomeComodo.trim() ? { comodo: nomeComodo.trim() } : {}),
        },
      });
      if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
      setAviso({ tipo: "ok", texto: tipo === "fotos" ? "Foto 360° gravada." : "Planta gravada." });
      setNomeComodo("");
      await abrir(codigo);
      carregarLista();
    } finally {
      setEnviando(false);
    }
  };

  const salvarRoteiro = async (t: Tour) => {
    const r = await chamar<{ tour: Tour }>(`/api/imobiliaria/tour360/${encodeURIComponent(t.codigo)}/roteiro`, {
      metodo: "PUT",
      corpo: { comodos: t.comodos, pontos: t.pontos, comodoInicial: t.comodoInicial },
    });
    if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
    setTour(r.dados.tour);
    setAviso({ tipo: "ok", texto: "Roteiro do tour gravado." });
  };

  const marcarNaPlanta = (ev: React.MouseEvent<HTMLImageElement>) => {
    if (!tour || !selecionado) return;
    const caixaImg = ev.currentTarget.getBoundingClientRect();
    const x = Math.round(((ev.clientX - caixaImg.left) / caixaImg.width) * 1000) / 1000;
    const y = Math.round(((ev.clientY - caixaImg.top) / caixaImg.height) * 1000) / 1000;
    setTour({ ...tour, comodos: tour.comodos.map((c) => (c.id === selecionado ? { ...c, x, y } : c)) });
  };

  const adicionarPonto = () => {
    const v = visualizador.current;
    if (!tour || !v || !destino) return;
    const de = v.getScene();
    if (de === destino) return setAviso({ tipo: "erro", texto: "Escolha outro cômodo de destino." });
    const ponto = {
      de,
      para: destino,
      yaw: Math.round(v.getYaw() * 10) / 10,
      pitch: Math.round(v.getPitch() * 10) / 10,
    };
    setTour({ ...tour, pontos: [...tour.pontos, ponto] });
  };

  return (
    <section className="op-cartao">
      <h2>Tour 360° com planta</h2>
      {armazenamento === null && (
        <div className="op-aviso erro">
          Armazenamento privado não configurado (DOCUMENTOS_GCS): o envio de fotos responde 503 até ser ligado.
        </div>
      )}
      {caixa}
      <div className="op-tabela-rolagem">
        <table className="op-tabela">
          <thead>
            <tr>
              <th>Imóvel</th>
              <th className="op-num">Fotos 360°</th>
              <th>Planta</th>
              <th className="op-num">Visualizações (30 dias)</th>
              <th className="op-num">Pedidos</th>
              <th className="op-num">Visitas</th>
              <th className="op-num">Propostas</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista?.map((i) => (
              <tr key={i.codigo}>
                <td>
                  {i.codigo} · {i.titulo}
                </td>
                <td className="op-num">{i.fotos360}</td>
                <td>{i.temPlanta ? "Sim" : "—"}</td>
                <td className="op-num">
                  {i.funil.visualizacoesTour} ({i.funil.visualizacoesTour30d})
                </td>
                <td className="op-num">{i.funil.pedidos}</td>
                <td className="op-num">{i.funil.visitas}</td>
                <td className="op-num">{i.funil.propostas}</td>
                <td>
                  <button type="button" className="op-botao sec" onClick={() => abrir(i.codigo)}>
                    Editar tour
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {lista && lista.length === 0 && <div className="op-vazio">Nenhum imóvel no acervo.</div>}

      {tour && (
        <div className="op-cartao">
          <h2>Tour do imóvel {tour.codigo}</h2>
          <div className="op-form">
            <label>
              Nome do cômodo da próxima foto
              <input value={nomeComodo} placeholder="Ex.: Sala" onChange={(e) => setNomeComodo(e.target.value)} />
            </label>
            <label>
              Foto 360° equirretangular (JPEG ou PNG, 2:1)
              <input
                type="file"
                accept="image/jpeg,image/png"
                disabled={enviando}
                onChange={(e) => enviar(e.target.files?.[0], "fotos")}
              />
            </label>
            <label>
              Planta (JPEG ou PNG)
              <input
                type="file"
                accept="image/jpeg,image/png"
                disabled={enviando}
                onChange={(e) => enviar(e.target.files?.[0], "planta")}
              />
            </label>
          </div>

          {tour.comodos.some((c) => c.fotoId && urls[c.fotoId]) && (
            <VisualizadorTour
              tour={tour}
              urlArquivo={(id) => urls[id] ?? ""}
              aoCriar={(v) => {
                visualizador.current = v;
              }}
            />
          )}

          <h3>Cômodos</h3>
          <ul>
            {tour.comodos.map((c) => (
              <li key={c.id}>
                <label>
                  <input
                    type="radio"
                    name="comodo"
                    checked={selecionado === c.id}
                    onChange={() => setSelecionado(c.id)}
                  />{" "}
                  {c.nome}{" "}
                  {c.x !== null
                    ? `(planta ${Math.round((c.x ?? 0) * 100)}%, ${Math.round((c.y ?? 0) * 100)}%)`
                    : "(fora da planta)"}
                  {tour.comodoInicial === c.id ? " · inicial" : ""}
                </label>{" "}
                <button
                  type="button"
                  className="op-botao sec"
                  onClick={() => setTour({ ...tour, comodoInicial: c.id })}
                >
                  Tornar inicial
                </button>
              </li>
            ))}
          </ul>
          {tour.planta && urls[tour.planta.id] && (
            <div>
              <p>Selecione um cômodo e clique na planta para posicioná-lo.</p>
              <img
                src={urls[tour.planta.id]}
                alt="Planta do imóvel (clique para posicionar o cômodo selecionado)"
                onClick={marcarNaPlanta}
                onKeyDown={() => undefined}
                style={{ maxWidth: 480, width: "100%", cursor: selecionado ? "crosshair" : "default", borderRadius: 8 }}
              />
            </div>
          )}

          <h3>Pontos de navegação</h3>
          <p>Gire o visualizador até a porta do cômodo, escolha o destino e adicione o ponto.</p>
          <div className="op-acoes">
            <select value={destino} onChange={(e) => setDestino(e.target.value)}>
              <option value="">Destino…</option>
              {tour.comodos
                .filter((c) => c.fotoId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
            </select>
            <button type="button" className="op-botao sec" disabled={!destino} onClick={adicionarPonto}>
              Adicionar ponto nesta direção
            </button>
          </div>
          <ul>
            {tour.pontos.map((p, idx) => (
              <li key={`${p.de}-${p.para}-${idx}`}>
                {tour.comodos.find((c) => c.id === p.de)?.nome} → {tour.comodos.find((c) => c.id === p.para)?.nome} (yaw{" "}
                {p.yaw}°, pitch {p.pitch}°){" "}
                <button
                  type="button"
                  className="op-botao sec"
                  onClick={() => setTour({ ...tour, pontos: tour.pontos.filter((_, i) => i !== idx) })}
                >
                  Remover
                </button>
              </li>
            ))}
          </ul>
          <div className="op-acoes">
            <button type="button" className="op-botao" onClick={() => salvarRoteiro(tour)}>
              Gravar roteiro
            </button>
            <a
              className="op-botao sec"
              href={`/tour/${encodeURIComponent(tour.codigo)}`}
              target="_blank"
              rel="noreferrer"
            >
              Abrir tour público
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
