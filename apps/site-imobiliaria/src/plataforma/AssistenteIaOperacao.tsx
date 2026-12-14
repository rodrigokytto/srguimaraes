/**
 * Assistente de IA da operação (Imobiliária e Resolve): busca no acervo por significado, curadoria das fotos,
 * roteiro de vídeo, orçamento express e triagem de mensagem. Cada resposta mostra qual motor respondeu; quando
 * o serviço de IA não está configurado, a tela diz isso em vez de mostrar resultado de exemplo.
 */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";
import { chamar } from "./operacao/api";
import "./operacao/operacao.css";

type Aba = "busca" | "fotos" | "roteiro" | "orcamento" | "triagem";
const ABAS: Array<{ id: Aba; rotulo: string }> = [
  { id: "busca", rotulo: "Busca no acervo" },
  { id: "fotos", rotulo: "Fotos do imóvel" },
  { id: "roteiro", rotulo: "Roteiro de vídeo" },
  { id: "orcamento", rotulo: "Orçamento Resolve" },
  { id: "triagem", rotulo: "Triagem Resolve" },
];
type Aviso = { tipo: "erro" | "ok" | "info"; texto: string } | null;
const reais = (v: number | null | undefined) =>
  typeof v === "number"
    ? v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })
    : "—";
const centavos = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Motor({ motor, iaReal, avisos }: { motor: string; iaReal: boolean; avisos?: string[] }) {
  return (
    <div className={`op-aviso ${iaReal ? "ok" : "info"}`}>
      {iaReal ? "Respondido por IA: " : "Sem IA nesta resposta: "}
      {motor}
      {avisos && avisos.length > 0 && (
        <ul>
          {avisos.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function useEnvio<T>() {
  const [aviso, setAviso] = useState<Aviso>(null);
  const [dados, setDados] = useState<T | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (url: string, corpo: unknown) => {
    setEnviando(true);
    setAviso(null);
    const r = await chamar<T>(url, { corpo });
    setEnviando(false);
    if (r.ok) setDados(r.dados);
    else {
      setDados(null);
      setAviso({ tipo: "erro", texto: r.erro });
    }
  };
  const caixa = aviso ? <div className={`op-aviso ${aviso.tipo}`}>{aviso.texto}</div> : null;
  return { dados, enviando, enviar, caixa };
}

interface RespBusca {
  motor: string;
  iaReal: boolean;
  acervoAvaliado: number;
  resultados: Array<{
    codigo: string;
    titulo: string;
    bairro: string;
    quartos: number;
    precoVenda: number | null;
    precoAluguel: number | null;
    nota: number;
    motivos: string[];
  }>;
}

function Busca() {
  const [consulta, setConsulta] = useState("");
  const { dados, enviando, enviar, caixa } = useEnvio<RespBusca>();
  return (
    <section className="op-cartao">
      <h2>Busca no acervo pelo que o cliente pediu</h2>
      <div className="op-aviso info">
        Escreva como o cliente falou ("casa com quintal para cachorro perto do centro"). A busca compara o sentido do
        pedido com os imóveis publicados e reservados.
      </div>
      {caixa}
      <form
        className="op-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (consulta.trim().length >= 2) enviar("/api/imobiliaria/busca-semantica", { consulta, limite: 10 });
        }}
      >
        <label className="op-inteiro">
          Pedido do cliente
          <input value={consulta} onChange={(e) => setConsulta(e.target.value)} maxLength={500} />
        </label>
        <div className="op-acoes">
          <button type="submit" className="op-botao" disabled={enviando}>
            {enviando ? "Buscando…" : "Buscar"}
          </button>
        </div>
      </form>
      {dados && (
        <>
          <Motor motor={`${dados.motor} · ${dados.acervoAvaliado} imóveis avaliados`} iaReal={dados.iaReal} />
          {dados.resultados.length === 0 ? (
            <div className="op-vazio">Nenhum imóvel do acervo combina com o pedido.</div>
          ) : (
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Imóvel</th>
                    <th>Bairro</th>
                    <th className="op-num">Quartos</th>
                    <th className="op-num">Venda</th>
                    <th className="op-num">Aluguel</th>
                    <th className="op-num">Semelhança</th>
                    <th>Por quê</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.resultados.map((r) => (
                    <tr key={r.codigo}>
                      <td>
                        <strong>{r.codigo}</strong> {r.titulo}
                      </td>
                      <td>{r.bairro}</td>
                      <td className="op-num">{r.quartos}</td>
                      <td className="op-num">{reais(r.precoVenda)}</td>
                      <td className="op-num">{reais(r.precoAluguel)}</td>
                      <td className="op-num">{r.nota.toLocaleString("pt-BR")}%</td>
                      <td>{r.motivos.join(" · ") || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}

interface RespFotos {
  motor: string;
  iaReal: boolean;
  avisos: string[];
  capaSugerida: string | null;
  notaMedia: number | null;
  fotos: Array<{
    url: string;
    comodo: string;
    nota: number | null;
    boaParaCapa: boolean;
    problemas: string[];
    origem: string;
  }>;
}

function Fotos() {
  const [codigo, setCodigo] = useState("");
  const { dados, enviando, enviar, caixa } = useEnvio<RespFotos>();
  return (
    <section className="op-cartao">
      <h2>Curadoria das fotos</h2>
      <div className="op-aviso info">
        O modelo de visão olha cada foto do imóvel: cômodo, qualidade para o anúncio e problemas. A ordem sugerida
        começa pela fachada e pela área de lazer.
      </div>
      {caixa}
      <form
        className="op-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (codigo.trim()) enviar("/api/imobiliaria/fotos/analisar-ia", { imovelCodigo: codigo.trim() });
        }}
      >
        <label>
          Código do imóvel
          <input value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} placeholder="CA1234" />
        </label>
        <div className="op-acoes">
          <button type="submit" className="op-botao" disabled={enviando}>
            {enviando ? "Analisando…" : "Analisar fotos"}
          </button>
        </div>
      </form>
      {dados && (
        <>
          <Motor motor={dados.motor} iaReal={dados.iaReal} avisos={dados.avisos} />
          <p>
            Nota média: <strong>{dados.notaMedia ?? "sem nota (precisa do modelo de visão)"}</strong>
          </p>
          <div className="op-grade">
            {dados.fotos.map((f, i) => (
              <div key={f.url} className="op-cartao">
                <img
                  src={f.url}
                  alt={`${i + 1}ª foto sugerida: ${f.comodo}`}
                  style={{ width: "100%", borderRadius: 8 }}
                />
                <p>
                  {i + 1}. <strong>{f.comodo}</strong> {f.nota !== null && `· nota ${f.nota}`}{" "}
                  {f.url === dados.capaSugerida && <span className="op-selo">Capa sugerida</span>}
                </p>
                {f.problemas.length > 0 && <p>{f.problemas.join("; ")}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

interface RespRoteiro {
  motor: string;
  iaReal: boolean;
  avisos: string[];
  roteiro: {
    titulo: string;
    duracaoSegundos: number;
    gancho: string;
    cenas: Array<{ inicio: number; fim: number; imagem: string; locucao: string }>;
    chamadaFinal: string;
    hashtags: string[];
  };
}

function Roteiro() {
  const [codigo, setCodigo] = useState("");
  const [duracao, setDuracao] = useState<30 | 60>(30);
  const { dados, enviando, enviar, caixa } = useEnvio<RespRoteiro>();
  const texto = dados
    ? [
        dados.roteiro.titulo,
        `Gancho: ${dados.roteiro.gancho}`,
        ...dados.roteiro.cenas.map((c) => `${c.inicio}s–${c.fim}s | ${c.imagem} | ${c.locucao}`),
        `Chamada: ${dados.roteiro.chamadaFinal}`,
        dados.roteiro.hashtags.join(" "),
      ].join("\n")
    : "";
  return (
    <section className="op-cartao">
      <h2>Roteiro de vídeo para redes sociais</h2>
      <div className="op-aviso info">O roteiro usa só os dados cadastrados do imóvel. Confira antes de gravar.</div>
      {caixa}
      <form
        className="op-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (codigo.trim())
            enviar("/api/imobiliaria/marketing/gerar-roteiro-video-ia", { imovelCodigo: codigo.trim(), duracao });
        }}
      >
        <label>
          Código do imóvel
          <input value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} placeholder="CA1234" />
        </label>
        <label>
          Duração
          <select value={duracao} onChange={(e) => setDuracao(Number(e.target.value) as 30 | 60)}>
            <option value={30}>30 segundos</option>
            <option value={60}>60 segundos</option>
          </select>
        </label>
        <div className="op-acoes">
          <button type="submit" className="op-botao" disabled={enviando}>
            {enviando ? "Escrevendo…" : "Gerar roteiro"}
          </button>
        </div>
      </form>
      {dados && (
        <>
          <Motor motor={dados.motor} iaReal={dados.iaReal} avisos={dados.avisos} />
          <h3>{dados.roteiro.titulo}</h3>
          <p>
            <strong>Gancho:</strong> {dados.roteiro.gancho}
          </p>
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Tempo</th>
                  <th>O que filmar</th>
                  <th>O que falar</th>
                </tr>
              </thead>
              <tbody>
                {dados.roteiro.cenas.map((c) => (
                  <tr key={`${c.inicio}-${c.fim}`}>
                    <td>
                      {c.inicio}s–{c.fim}s
                    </td>
                    <td>{c.imagem}</td>
                    <td>{c.locucao}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            <strong>Chamada:</strong> {dados.roteiro.chamadaFinal}
          </p>
          <p>{dados.roteiro.hashtags.join(" ")}</p>
          <div className="op-acoes">
            <button type="button" className="op-botao sec" onClick={() => navigator.clipboard?.writeText(texto)}>
              Copiar roteiro
            </button>
          </div>
        </>
      )}
    </section>
  );
}

interface RespOrcamento {
  numero: string;
  motor: string;
  origem: "ia" | "regra";
  iaReal: boolean;
  avisos: string[];
  diagnostico: string;
  severidade: string;
  perguntasAoCliente: string[];
  itens: Array<{ codigo: string; descricao: string; unidade: string; quantidade: number; totalCentavos: number }>;
  totalCentavos: number;
  envio: { enviado: true; canal: string } | { enviado: false; motivo: string } | null;
}

function Orcamento() {
  const [bairro, setBairro] = useState("");
  const [descricao, setDescricao] = useState("");
  const [protocolo, setProtocolo] = useState("");
  const [enviarCliente, setEnviarCliente] = useState(false);
  const { dados, enviando, enviar, caixa } = useEnvio<RespOrcamento>();
  return (
    <section className="op-cartao">
      <h2>Orçamento express da Resolve</h2>
      <div className="op-aviso info">
        A IA escolhe os serviços do catálogo cadastrado; o preço é o do catálogo. O orçamento fica gravado. Com a ordem
        informada, dá para enviar ao cliente pelo WhatsApp oficial, respeitando o consentimento e o limite de contato.
      </div>
      {caixa}
      <form
        className="op-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (descricao.trim())
            enviar("/api/erp/resolve/ia/orcamento-express", {
              descricaoPatologia: descricao,
              ...(bairro.trim() ? { bairro } : {}),
              ...(protocolo.trim() ? { protocolo: protocolo.trim().toUpperCase(), enviar: enviarCliente } : {}),
            });
        }}
      >
        <label>
          Bairro
          <input value={bairro} onChange={(e) => setBairro(e.target.value)} maxLength={80} />
        </label>
        <label>
          Ordem (opcional)
          <input
            value={protocolo}
            onChange={(e) => setProtocolo(e.target.value)}
            placeholder="RES-2026-000001"
            maxLength={20}
          />
        </label>
        <label className="op-inteiro">
          O que o cliente descreveu
          <textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={3} maxLength={2000} />
        </label>
        {protocolo.trim() && (
          <label>
            <input type="checkbox" checked={enviarCliente} onChange={(e) => setEnviarCliente(e.target.checked)} />{" "}
            Enviar ao cliente pelo WhatsApp
          </label>
        )}
        <div className="op-acoes">
          <button type="submit" className="op-botao" disabled={enviando}>
            {enviando ? "Orçando…" : "Orçar"}
          </button>
        </div>
      </form>
      {dados && (
        <>
          <Motor motor={dados.motor} iaReal={dados.iaReal} avisos={dados.avisos} />
          <p>
            <strong>{dados.numero}</strong> · {dados.diagnostico} · gravidade {dados.severidade}
          </p>
          {dados.envio &&
            (dados.envio.enviado ? (
              <div className="op-aviso info">Enviado ao cliente ({dados.envio.canal}).</div>
            ) : (
              <div className="op-aviso erro">Não enviado: {dados.envio.motivo}</div>
            ))}
          {dados.itens.length > 0 && (
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Serviço</th>
                    <th className="op-num">Qtd.</th>
                    <th className="op-num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.itens.map((i) => (
                    <tr key={i.codigo}>
                      <td>
                        {i.descricao} <small>({i.codigo})</small>
                      </td>
                      <td className="op-num">
                        {i.quantidade} {i.unidade}
                      </td>
                      <td className="op-num">{centavos(i.totalCentavos)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td>
                      <strong>Total</strong>
                    </td>
                    <td />
                    <td className="op-num">
                      <strong>{centavos(dados.totalCentavos)}</strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          {dados.perguntasAoCliente.length > 0 && (
            <>
              <h3>Perguntar ao cliente</h3>
              <ul>
                {dados.perguntasAoCliente.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}

interface RespTriagem {
  motor: string;
  iaReal: boolean;
  avisos: string[];
  triagem: {
    alertaRiscoCritico: boolean;
    instrucaoSegurancaImediata: string | null;
    categoria: string;
    urgencia: string;
    resposta: string;
    exigeAprovacaoHumana: boolean;
  };
}

function Triagem() {
  const [mensagem, setMensagem] = useState("");
  const { dados, enviando, enviar, caixa } = useEnvio<RespTriagem>();
  return (
    <section className="op-cartao">
      <h2>Triagem da mensagem do cliente</h2>
      <div className="op-aviso info">
        Cole a mensagem do cliente. Risco elétrico ou de alagamento sempre gera a instrução de segurança, com ou sem IA.
        A resposta passa pela moderação; nada é enviado daqui.
      </div>
      {caixa}
      <form
        className="op-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (mensagem.trim().length >= 2)
            enviar("/api/erp/resolve/ia/chat-diagnostico", { mensagemCliente: mensagem });
        }}
      >
        <label className="op-inteiro">
          Mensagem
          <textarea value={mensagem} onChange={(e) => setMensagem(e.target.value)} rows={3} maxLength={2000} />
        </label>
        <div className="op-acoes">
          <button type="submit" className="op-botao" disabled={enviando}>
            {enviando ? "Classificando…" : "Classificar"}
          </button>
        </div>
      </form>
      {dados && (
        <>
          <Motor motor={dados.motor} iaReal={dados.iaReal} avisos={dados.avisos} />
          {dados.triagem.alertaRiscoCritico && (
            <div className="op-aviso erro">{dados.triagem.instrucaoSegurancaImediata}</div>
          )}
          <p>
            Categoria: <strong>{dados.triagem.categoria}</strong> · urgência <strong>{dados.triagem.urgencia}</strong>
            {dados.triagem.exigeAprovacaoHumana && <span className="op-selo">Revisar antes de enviar</span>}
          </p>
          <label className="op-inteiro">
            Resposta sugerida
            <textarea readOnly rows={6} value={dados.triagem.resposta} />
          </label>
        </>
      )}
    </section>
  );
}

export default function AssistenteIaOperacao({ abaInicial = "busca" }: { abaInicial?: Aba }) {
  const [params, setParams] = useSearchParams();
  const site = useSite();
  const ehGuimaraes = ehGuimaraesConstrutora(site);
  // A Guimarães não opera a linha Resolve: orçamento e triagem de serviços ficam só na empresa Resolve.
  const abas = ehGuimaraes ? ABAS.filter((a) => a.id !== "orcamento" && a.id !== "triagem") : ABAS;
  const abaDaUrl = params.get("aba");
  const inicial = abas.some((a) => a.id === abaDaUrl)
    ? (abaDaUrl as Aba)
    : abas.some((a) => a.id === abaInicial)
      ? abaInicial
      : "busca";
  const [aba, setAbaEstado] = useState<Aba>(inicial);
  const setAba = (a: Aba) => {
    setAbaEstado(a);
    setParams({ aba: a }, { replace: true });
  };
  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Assistente de IA</h1>
          <p>
            {ehGuimaraes
              ? "IA da plataforma na operação imobiliária da Guimarães, com dados reais do acervo."
              : "IA da plataforma na operação da Imobiliária e da Resolve, com dados reais do acervo."}
          </p>
        </div>
      </div>
      <div className="op-acoes">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`op-botao ${aba === a.id ? "" : "sec"}`}
            onClick={() => setAba(a.id)}
          >
            {a.rotulo}
          </button>
        ))}
      </div>
      {aba === "busca" && <Busca />}
      {aba === "fotos" && <Fotos />}
      {aba === "roteiro" && <Roteiro />}
      {aba === "orcamento" && !ehGuimaraes && <Orcamento />}
      {aba === "triagem" && !ehGuimaraes && <Triagem />}
    </div>
  );
}
