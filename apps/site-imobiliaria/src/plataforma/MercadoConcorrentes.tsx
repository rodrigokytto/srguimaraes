import { Building2, ClipboardPaste, ExternalLink, RefreshCw, Save } from "lucide-react";
import { type FormEvent, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

/*
 * Concorrentes que não entram por coleta automática:
 * - captura assistida: o corretor cola o texto de um anúncio que viu no site do concorrente, confere os campos e
 *   salva. O texto não é guardado; telefone e e-mail são descartados antes da leitura;
 * - construtoras: dados abertos do Minha Casa Minha Vida e catálogo dos sites que permitem robôs.
 */

type Campos = Awaited<ReturnType<typeof api.leiloes.mercado.capturar.analisar.mutate>>["campos"];
const CONCORRENTES = [
  "Grupo Moradda",
  "Nova Negócios Imobiliários",
  "Bento Imóveis MT",
  "Andreia Barela Imóveis",
  "Blessed Imobiliária",
  "TGA Imóveis",
  "Imobiliária Contrat",
  "Patrícia Negócios Imobiliários",
  "Construtora Lorenzetti",
  "Elevare Construtora",
];
const TIPOS: [Campos["tipo"], string][] = [
  ["casa", "Casa"],
  ["apartamento", "Apartamento"],
  ["terreno", "Terreno"],
  ["rural", "Rural"],
  ["comercial", "Comercial"],
  ["galpao", "Galpão"],
  ["outro", "Outro"],
];
const reais = (v: number | null | undefined) =>
  v === null || v === undefined
    ? "—"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
const dia = (s: string | null | undefined) =>
  s
    ? new Date(s.length === 10 ? `${s}T12:00:00Z` : s).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" })
    : "—";
const numeroOuNulo = (s: string) => (s.trim() === "" ? null : Number(s.replace(/\./g, "").replace(",", ".")));
const inteiroOuNulo = (s: string) => {
  const n = numeroOuNulo(s);
  return n === null || !Number.isFinite(n) ? null : Math.round(n);
};

export function CapturaConcorrente() {
  const ambiente = useAmbiente(),
    pode = temPermissao(ambiente, "imobiliaria.imovel.gravar");
  const recentes = useCarregar(() => api.leiloes.mercado.capturar.recentes.query({ site: SITE }), []);
  const [url, setUrl] = useState(""),
    [concorrente, setConcorrente] = useState(CONCORRENTES[0]!),
    [outro, setOutro] = useState(""),
    [texto, setTexto] = useState(""),
    [campos, setCampos] = useState<Campos | null>(null),
    [avisos, setAvisos] = useState<string[]>([]),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [ok, setOk] = useState("");
  const nomeConcorrente = concorrente === "outro" ? outro.trim() : concorrente;
  const analisar = async (e: FormEvent) => {
    e.preventDefault();
    setErro("");
    setOk("");
    setOcupado(true);
    try {
      const r = await api.leiloes.mercado.capturar.analisar.mutate({
        site: SITE,
        url,
        concorrente: nomeConcorrente,
        texto,
      });
      setCampos(r.campos);
      setAvisos(r.avisos);
      // O texto colado pode ter contato do anunciante: sai da tela assim que os campos são lidos.
      setTexto("");
    } catch (x) {
      setErro(mensagemErro(x));
    } finally {
      setOcupado(false);
    }
  };
  const salvar = async () => {
    if (!campos) return;
    setErro("");
    setOcupado(true);
    try {
      await api.leiloes.mercado.capturar.salvar.mutate({ site: SITE, campos });
      setOk(`Anúncio de ${campos.concorrente} salvo. Ele entra no comparativo e vale 30 dias.`);
      setCampos(null);
      setUrl("");
      recentes.recarregar();
    } catch (x) {
      setErro(mensagemErro(x));
    } finally {
      setOcupado(false);
    }
  };
  const mudar = <K extends keyof Campos>(k: K, v: Campos[K]) => setCampos((c) => (c ? { ...c, [k]: v } : c));
  const semComodos = campos?.tipo === "terreno" || campos?.tipo === "rural";
  return (
    <section className="mdi-bloco" aria-labelledby="mdi-captura">
      <h2 id="mdi-captura">Anúncios de concorrentes (captura do corretor)</h2>
      <p>
        Para os sites que não permitem leitura automática: abra o anúncio, selecione a página inteira (Ctrl+A), copie e
        cole aqui. A plataforma sugere os campos, você confere e salva. O texto não é guardado, e telefone, e-mail e
        CRECI de pessoa são descartados.
      </p>
      {pode ? (
        !campos ? (
          <form className="mdi-form" onSubmit={analisar}>
            <label>
              Concorrente
              <select
                aria-label="Concorrente da captura"
                value={concorrente}
                onChange={(e) => setConcorrente(e.target.value)}
              >
                {CONCORRENTES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
                <option value="outro">Outra empresa…</option>
              </select>
            </label>
            {concorrente === "outro" && (
              <label>
                Nome da empresa
                <input value={outro} required minLength={2} maxLength={80} onChange={(e) => setOutro(e.target.value)} />
              </label>
            )}
            <label className="mdi-largo">
              Link do anúncio
              <input
                type="url"
                required
                placeholder="https://…"
                value={url}
                maxLength={1000}
                onChange={(e) => setUrl(e.target.value)}
              />
            </label>
            <label className="mdi-largo">
              Texto da página
              <textarea
                required
                minLength={20}
                maxLength={60000}
                rows={6}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
              />
            </label>
            <div className="mdi-botoes mdi-largo">
              <button type="submit" disabled={ocupado}>
                <ClipboardPaste aria-hidden="true" /> {ocupado ? "Lendo…" : "Ler anúncio"}
              </button>
            </div>
          </form>
        ) : (
          <div className="mdi-form">
            {avisos.length > 0 && (
              <ul className="mdi-lista mdi-largo">
                {avisos.map((a) => (
                  <li key={a} className="atencao">
                    {a}
                  </li>
                ))}
              </ul>
            )}
            <label className="mdi-largo">
              Título
              <input value={campos.titulo} maxLength={140} onChange={(e) => mudar("titulo", e.target.value)} />
            </label>
            <label>
              Tipo
              <select value={campos.tipo} onChange={(e) => mudar("tipo", e.target.value as Campos["tipo"])}>
                {TIPOS.map(([v, r]) => (
                  <option key={v} value={v}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Operação
              <select value={campos.operacao} onChange={(e) => mudar("operacao", e.target.value as Campos["operacao"])}>
                <option value="venda">Venda</option>
                <option value="locacao">Locação</option>
              </select>
            </label>
            <label>
              Preço (R$)
              <input
                inputMode="decimal"
                value={campos.preco || ""}
                onChange={(e) => mudar("preco", numeroOuNulo(e.target.value) ?? 0)}
              />
            </label>
            <label>
              Área (m²)
              <input
                inputMode="decimal"
                value={campos.area ?? ""}
                onChange={(e) => mudar("area", numeroOuNulo(e.target.value))}
              />
            </label>
            <label>
              Cidade
              <input value={campos.cidade} maxLength={100} onChange={(e) => mudar("cidade", e.target.value)} />
            </label>
            <label>
              Bairro
              <input value={campos.bairro} maxLength={100} onChange={(e) => mudar("bairro", e.target.value)} />
            </label>
            {!semComodos &&
              (
                [
                  ["quartos", "Quartos"],
                  ["suites", "Suítes"],
                  ["banheiros", "Banheiros"],
                  ["vagas", "Vagas"],
                ] as const
              ).map(([k, r]) => (
                <label key={k}>
                  {r}
                  <input
                    inputMode="numeric"
                    value={campos[k] ?? ""}
                    onChange={(e) => mudar(k, inteiroOuNulo(e.target.value))}
                  />
                </label>
              ))}
            <div className="mdi-botoes mdi-largo">
              <button type="button" disabled={ocupado || !campos.preco} onClick={salvar}>
                <Save aria-hidden="true" /> Salvar no radar
              </button>
              <button type="button" className="secundario" disabled={ocupado} onClick={() => setCampos(null)}>
                Descartar
              </button>
            </div>
          </div>
        )
      ) : (
        <p className="mdi-vazio">Quem registra é o corretor ou o gestor com permissão de editar imóveis.</p>
      )}
      {ok && <p className="mdi-aviso">{ok}</p>}
      {erro && <p className="mdi-erro">{erro}</p>}
      {recentes.dados && recentes.dados.length > 0 && (
        <div className="mdi-tabela">
          <table>
            <thead>
              <tr>
                <th>Concorrente</th>
                <th>Imóvel</th>
                <th>Bairro</th>
                <th>Preço</th>
                <th>Área</th>
                <th>Capturado em</th>
              </tr>
            </thead>
            <tbody>
              {recentes.dados.map((a) => (
                <tr key={a.id}>
                  <td>{a.concorrente ?? "—"}</td>
                  <td>
                    <a href={a.url} target="_blank" rel="noreferrer">
                      {a.titulo.replace(/ · [^·]+$/, "")} <ExternalLink aria-hidden="true" className="mdi-ico" />
                    </a>
                  </td>
                  <td>{a.bairro || a.cidade}</td>
                  <td>
                    {reais(a.preco)}
                    {a.operacao === "locacao" ? "/mês" : ""}
                  </td>
                  <td>{a.area ? `${a.area.toLocaleString("pt-BR")} m²` : "—"}</td>
                  <td>{dia(a.observadoEm)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const FAIXA: Record<string, string> = {
  "1": "Faixa 1",
  "2": "Faixa 2",
  "3": "Faixa 3",
  "4": "Faixa 4",
  "fora das faixas": "Fora das faixas",
};

export function ConstrutorasRegiao() {
  const ambiente = useAmbiente(),
    pode = temPermissao(ambiente, "integracoes.verificar");
  const r = useCarregar(() => api.leiloes.mercado.construtoras.consultar.query({ site: SITE }), []);
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [todos, setTodos] = useState(false);
  const atualizar = async () => {
    setOcupado(true);
    setErro("");
    try {
      await api.leiloes.mercado.construtoras.atualizar.mutate({ site: SITE, confirmado: true });
      r.recarregar();
    } catch (x) {
      setErro(mensagemErro(x));
    } finally {
      setOcupado(false);
    }
  };
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (r.carregando && !r.dados) return <Carregando texto="Lendo construtoras da região…" />;
  const d = r.dados;
  const lista = d ? (todos ? d.empreendimentos : d.empreendimentos.slice(0, 12)) : [];
  return (
    <section className="mdi-bloco" aria-labelledby="mdi-construtoras">
      <div className="mdi-topo">
        <div>
          <h2 id="mdi-construtoras">
            <Building2 aria-hidden="true" className="mdi-ico-titulo" /> Construtoras e lançamentos da região
          </h2>
          <p>
            Construtoras quase não publicam preço. O valor aparece nos dados abertos do Minha Casa Minha Vida
            (Ministério das Cidades): financiamentos com FGTS por cidade e empreendimentos com a construtora, as
            unidades e o valor contratado. O valor financiado não é o preço de tabela; serve de referência do mercado de
            imóveis novos.
          </p>
        </div>
        {pode && (
          <button type="button" onClick={atualizar} disabled={ocupado}>
            <RefreshCw aria-hidden="true" /> {ocupado ? "Atualizando…" : "Atualizar agora"}
          </button>
        )}
      </div>
      {erro && <p className="mdi-erro">{erro}</p>}
      {!d ? (
        <p className="mdi-vazio">
          Ainda sem dados de construtoras. Confira a configuração da fonte em Integrações ou solicite a atualização.
        </p>
      ) : (
        <>
          <p className="mdi-rodape">
            Fontes:{" "}
            {d.referencias
              .map((x) =>
                x.fonte === "site_lorenzetti"
                  ? "site da Construtora Lorenzetti"
                  : `${x.fonte === "mcmv_subsidiado" ? "MCMV empreendimentos" : "MCMV financiamentos FGTS"} (${dia(x.referencia)})`,
              )
              .join(" · ")}
            . Coletado em {dia(d.coletadoEm)}.
          </p>
          <h3>Financiamentos MCMV com FGTS · 12 meses até {d.janela.ate.split("-").reverse().join("/")}</h3>
          <div className="mdi-tabela">
            <table>
              <thead>
                <tr>
                  <th>Cidade</th>
                  <th>Unidades</th>
                  <th>Financiamento médio</th>
                  <th>Por faixa</th>
                  <th>Anos anteriores</th>
                </tr>
              </thead>
              <tbody>
                {d.porCidade.map((c) => (
                  <tr key={c.cidade}>
                    <td>{c.cidade}</td>
                    <td>{c.unidades12m.toLocaleString("pt-BR")}</td>
                    <td>{reais(c.financiamentoMedio12m)}</td>
                    <td>
                      {c.faixas
                        .map((f) => `${FAIXA[f.faixa] ?? f.faixa}: ${f.unidades} · ${reais(f.financiamentoMedio)}`)
                        .join(" | ") || "—"}
                    </td>
                    <td>{c.anos.map((a) => `${a.ano}: ${a.unidades} · ${reais(a.financiamentoMedio)}`).join(" | ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>Empreendimentos</h3>
          <div className="mdi-tabela">
            <table>
              <thead>
                <tr>
                  <th>Empreendimento</th>
                  <th>Construtora</th>
                  <th>Cidade</th>
                  <th>Situação</th>
                  <th>Unidades</th>
                  <th>Valor por unidade</th>
                  <th>Tipologia</th>
                  <th>Contrato</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((e) => (
                  <tr key={e.id}>
                    <td>
                      {e.url ? (
                        <a href={e.url} target="_blank" rel="noreferrer">
                          {e.nome} <ExternalLink aria-hidden="true" className="mdi-ico" />
                        </a>
                      ) : (
                        e.nome
                      )}
                    </td>
                    <td>{e.construtora}</td>
                    <td>{e.cidade}</td>
                    <td>
                      {e.situacao}
                      {e.modalidade ? ` · ${e.modalidade}` : ""}
                    </td>
                    <td>{e.unidades ?? "—"}</td>
                    <td>{reais(e.valorPorUnidade)}</td>
                    <td>
                      {[
                        e.quartos
                          ? `${e.quartos.min === e.quartos.max ? e.quartos.min : `${e.quartos.min}–${e.quartos.max}`} quartos`
                          : "",
                        e.area
                          ? `${e.area.min === e.area.max ? e.area.min.toLocaleString("pt-BR") : `${e.area.min.toLocaleString("pt-BR")}–${e.area.max.toLocaleString("pt-BR")}`} m²`
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>
                    <td>{dia(e.assinadoEm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {d.empreendimentos.length > 12 && (
            <button type="button" className="mdi-link" onClick={() => setTodos((v) => !v)}>
              {todos ? "Mostrar só os 12 mais recentes" : `Ver os ${d.empreendimentos.length} empreendimentos`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
