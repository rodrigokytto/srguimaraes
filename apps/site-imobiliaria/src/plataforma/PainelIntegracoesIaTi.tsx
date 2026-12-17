/**
 * Plataforma › Integrações de IA e TI — tela real do roteador de motores.
 *
 * Tudo o que aparece aqui vem do servidor: estado de cada motor (chave no ambiente ou gravada e cifrada),
 * último teste feito de verdade no fornecedor, resposta do playground com o motor que respondeu e as
 * tentativas que falharam, bateria de validação medida agora e histórico das mensagens. Não há resposta,
 * latência nem "100% homologado" fixos no código.
 */
import {
  Activity,
  CheckCircle2,
  KeyRound,
  Play,
  RefreshCw,
  Server,
  Shield,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import "./painel-integracoes-ia.css";

const BASE = "/api/admin/ia/roteador";

type IdMotor = "gemini" | "claude" | "gpt" | "groq" | "together" | "openrouter" | "huggingface" | "proprio";

interface Teste {
  motorId: IdMotor;
  em: string;
  ok: boolean;
  ms: number;
  modelo: string;
  resposta?: string;
  erro?: string;
}

interface Motor {
  id: IdMotor;
  nome: string;
  modelo: string;
  baseURL?: string;
  enderecoEditavel: boolean;
  ativo: boolean;
  configurado: boolean;
  origemChave: "ambiente" | "painel" | "nenhuma";
  chaveMascara?: string;
  politica: "gcp" | "externo";
  ondeObter: string;
  ultimoTeste?: Teste;
}

interface Tentativa {
  motorId: IdMotor;
  motor: string;
  modelo: string;
  ok: boolean;
  ms: number;
  erro?: string;
  pulado?: string;
}

interface Resposta {
  ok: boolean;
  texto: string;
  motorRespondido: IdMotor | null;
  modeloRespondido: string | null;
  ms: number;
  tokensEntrada: number;
  tokensSaida: number;
  tentativas: Tentativa[];
  guardiao: {
    piiEntrada: number;
    piiSaida: number;
    entradaMascarada: boolean;
    moderacao?: string;
    bloqueado?: boolean;
  };
}

interface Mensagem {
  id: string;
  em: string;
  autor: string;
  prompt: string;
  resposta: string;
  motorRespondido: IdMotor | null;
  modeloRespondido: string | null;
  ms: number;
  tokensEntrada: number;
  tokensSaida: number;
  tentativas: Tentativa[];
}

interface Validacao {
  em: string;
  total: number;
  testadosDeVerdade: number;
  aprovados: number;
  reprovados: number;
  semCredencial: number;
  resultados: Teste[];
}

type Aba = "motores" | "playground" | "validacao" | "historico" | "guardiao";

async function api<T>(caminho: string, opcoes: { metodo?: string; corpo?: unknown } = {}): Promise<T> {
  const token = lerTokenPainel();
  const res = await fetch(caminho, {
    method: opcoes.metodo ?? "GET",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    ...(opcoes.corpo !== undefined ? { body: JSON.stringify(opcoes.corpo) } : {}),
  });
  const dados = (await res.json().catch(() => ({}))) as T & { erro?: string };
  if (!res.ok) throw new Error(dados.erro || `Falha (HTTP ${res.status}).`);
  return dados;
}

const quando = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
};

export default function PainelIntegracoesIaTi() {
  const [aba, setAba] = useState<Aba>("motores");
  return (
    <div className="pi-ia">
      <header className="pi-ia-topo">
        <div>
          <h1>Integrações de IA e TI</h1>
          <p>
            Roteador real: primeiro o <b>Gemini</b>; se falhar, o próximo motor ligado na ordem Claude → GPT → Groq →
            Cerebras → Together → SambaNova → OpenRouter → NVIDIA NIM → Mistral → Hugging Face → Cloudflare Workers AI →
            GitHub Models → servidor próprio. Todos recebem as mesmas instruções e passam pelo guardião antes da
            resposta. O motor que respondeu fica gravado em cada mensagem.
          </p>
        </div>
      </header>
      <div className="pi-ia-abas" role="tablist" aria-label="Seções">
        {(
          [
            ["motores", "Motores e ordem"],
            ["playground", "Playground"],
            ["validacao", "Validação real"],
            ["historico", "Histórico"],
            ["guardiao", "Guardião"],
          ] as const
        ).map(([v, r]) => (
          <button key={v} type="button" role="tab" aria-selected={aba === v} onClick={() => setAba(v)}>
            {r}
          </button>
        ))}
      </div>
      {aba === "motores" && <Motores />}
      {aba === "playground" && <Playground />}
      {aba === "validacao" && <ValidacaoReal />}
      {aba === "historico" && <Historico />}
      {aba === "guardiao" && <Guardiao />}
    </div>
  );
}

function Motores() {
  const [motores, setMotores] = useState<Motor[] | null>(null);
  const [chavePainel, setChavePainel] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [testando, setTestando] = useState<string | null>(null);
  const [editando, setEditando] = useState<Motor | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const r = await api<{ motores: Motor[]; chavePainelHabilitada: boolean }>(`${BASE}/motores`);
      setMotores(r.motores);
      setChavePainel(r.chavePainelHabilitada);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function testar(m: Motor) {
    setTestando(m.id);
    setAviso(null);
    try {
      const r = await api<{ teste: Teste }>(`${BASE}/motores/${m.id}/testar`, { metodo: "POST", corpo: {} });
      setAviso(
        r.teste.ok
          ? `${m.nome} respondeu de verdade em ${r.teste.ms} ms (resposta: "${r.teste.resposta ?? ""}").`
          : `${m.nome} não respondeu: ${r.teste.erro}`,
      );
    } catch (e) {
      setAviso(e instanceof Error ? e.message : String(e));
    }
    setTestando(null);
    await carregar();
  }

  async function alternar(m: Motor) {
    try {
      await api(`${BASE}/motores/${m.id}/configurar`, { metodo: "POST", corpo: { ativo: !m.ativo } });
      await carregar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : String(e));
    }
  }

  if (erro) return <div className="pi-ia-aviso pi-ia-erro">{erro}</div>;
  if (!motores) return <div className="pi-ia-aviso">Carregando motores…</div>;

  const primeiro = motores.find((m) => m.ativo && m.configurado);
  return (
    <>
      <div className="pi-ia-aviso">
        <Sparkles size={16} /> Quem responde hoje:{" "}
        <b>{primeiro ? `${primeiro.nome} (${primeiro.modelo})` : "nenhum motor com credencial"}</b>. Os demais entram só
        se ele falhar.
      </div>
      {!chavePainel && (
        <div className="pi-ia-aviso pi-ia-erro">
          O servidor não tem IA_SEGREDO_CHAVES: por enquanto só valem chaves de variável de ambiente. Defina o segredo
          para gravar chaves por esta tela.
        </div>
      )}
      {aviso && <div className="pi-ia-aviso">{aviso}</div>}
      <div className="pi-ia-grade">
        {motores.map((m, i) => {
          const t = m.ultimoTeste;
          return (
            <article key={m.id} className="pi-ia-card" data-ok={m.ativo && m.configurado}>
              <div className="pi-ia-card-topo">
                <span className="pi-ia-ordem">{i + 1}</span>
                <div>
                  <h2>{m.nome}</h2>
                  <p>
                    Modelo: <code>{m.modelo}</code>
                  </p>
                  {m.baseURL && (
                    <p>
                      Endereço: <code>{m.baseURL}</code>
                    </p>
                  )}
                </div>
                {!m.ativo ? (
                  <span className="pi-ia-selo neutro">Desligado</span>
                ) : m.configurado ? (
                  <span className="pi-ia-selo ok">Com credencial</span>
                ) : (
                  <span className="pi-ia-selo falha">Sem chave</span>
                )}
              </div>
              <p className="pi-ia-linha">
                <KeyRound size={14} />{" "}
                {m.origemChave === "ambiente"
                  ? `Chave vinda do ambiente (${m.chaveMascara}).`
                  : m.origemChave === "painel"
                    ? `Chave gravada e cifrada no painel (${m.chaveMascara}).`
                    : m.id === "proprio"
                      ? "Precisa do endereço público do servidor (vLLM, SGLang ou Ollama)."
                      : `Sem chave. Obtenha em ${m.ondeObter}.`}
              </p>
              <p className="pi-ia-linha">
                {m.politica === "gcp" ? (
                  <>
                    <Server size={14} /> Dado fica no ambiente do grupo.
                  </>
                ) : (
                  <>
                    <Shield size={14} /> Dado externo: CPF, CNPJ, e-mail e telefone vão mascarados.
                  </>
                )}
              </p>
              {t ? (
                <p className={`pi-ia-linha ${t.ok ? "ok" : "falha"}`}>
                  {t.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />} Último teste {quando(t.em)}:{" "}
                  {t.ok ? `respondeu em ${t.ms} ms` : t.erro}
                </p>
              ) : (
                <p className="pi-ia-linha neutro">Nunca testado neste painel.</p>
              )}
              <div className="pi-ia-acoes">
                <button type="button" className="principal" disabled={testando !== null} onClick={() => void testar(m)}>
                  {testando === m.id ? <RefreshCw size={14} className="girando" /> : <Play size={14} />} Testar agora
                </button>
                <button type="button" onClick={() => setEditando(m)}>
                  <KeyRound size={14} /> {m.id === "proprio" ? "Endereço e modelo" : "Chave e modelo"}
                </button>
                <button type="button" onClick={() => void alternar(m)}>
                  {m.ativo ? "Desligar" : "Ligar"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {editando && <ModalConfig motor={editando} fechar={() => setEditando(null)} salvo={() => void carregar()} />}
    </>
  );
}

function ModalConfig({ motor, fechar, salvo }: { motor: Motor; fechar: () => void; salvo: () => void }) {
  const [chave, setChave] = useState("");
  const [modelo, setModelo] = useState(motor.modelo);
  const [endereco, setEndereco] = useState(motor.baseURL ?? "");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function gravar(remover = false) {
    setSalvando(true);
    setErro(null);
    try {
      await api(`${BASE}/motores/${motor.id}/configurar`, {
        metodo: "POST",
        corpo: {
          ...(remover ? { removerChave: true } : chave.trim() ? { chave: chave.trim() } : {}),
          modelo,
          ...(motor.enderecoEditavel || motor.id === "proprio" ? { baseURL: endereco } : {}),
        },
      });
      salvo();
      fechar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    }
    setSalvando(false);
  }

  return (
    <div className="pi-ia-modal-fundo" role="dialog" aria-modal="true">
      <div className="pi-ia-modal">
        <h2>{motor.nome}</h2>
        <p>Obtenha a chave em {motor.ondeObter}. Ela é cifrada no servidor e nunca volta para a tela.</p>
        {motor.id !== "proprio" && (
          <label>
            Chave de API {motor.origemChave === "painel" && `(gravada: ${motor.chaveMascara}; deixe vazio para manter)`}
            <input type="password" value={chave} onChange={(e) => setChave(e.target.value)} autoComplete="off" />
          </label>
        )}
        <label>
          Modelo
          <input value={modelo} onChange={(e) => setModelo(e.target.value)} />
        </label>
        {(motor.enderecoEditavel || motor.id === "proprio") && (
          <label>
            Endereço da API compatível com OpenAI
            <input
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              placeholder="https://ia.suaempresa.com/v1"
            />
          </label>
        )}
        {erro && <div className="pi-ia-aviso pi-ia-erro">{erro}</div>}
        <div className="pi-ia-acoes fim">
          <button type="button" onClick={fechar}>
            Cancelar
          </button>
          {motor.origemChave === "painel" && (
            <button type="button" onClick={() => void gravar(true)} disabled={salvando}>
              Remover chave gravada
            </button>
          )}
          <button type="button" className="principal" onClick={() => void gravar()} disabled={salvando}>
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}

function Playground() {
  const [prompt, setPrompt] = useState(
    "Auditar o quantitativo de aço CA-50 (10,0 mm e 8,0 mm) para a fundação de uma residência unifamiliar de 135 m² em Tangará da Serra/MT. Liste as premissas.",
  );
  const [instrucoes, setInstrucoes] = useState("");
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [rodando, setRodando] = useState(false);

  async function executar() {
    setRodando(true);
    setErro(null);
    setResposta(null);
    try {
      const r = await api<{ resposta: Resposta }>(`${BASE}/executar`, {
        metodo: "POST",
        corpo: { prompt, ...(instrucoes.trim() ? { instrucoes: instrucoes.trim() } : {}) },
      });
      setResposta(r.resposta);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    }
    setRodando(false);
  }

  return (
    <section className="pi-ia-painel">
      <label>
        Prompt
        <textarea rows={6} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      </label>
      <label>
        Instruções do sistema (vazio usa as instruções padrão do KyttoIA; todos os motores recebem as mesmas)
        <textarea rows={3} value={instrucoes} onChange={(e) => setInstrucoes(e.target.value)} />
      </label>
      <div className="pi-ia-acoes">
        <button
          type="button"
          className="principal"
          onClick={() => void executar()}
          disabled={rodando || !prompt.trim()}
        >
          {rodando ? <RefreshCw size={14} className="girando" /> : <Play size={14} />}{" "}
          {rodando ? "Executando…" : "Executar"}
        </button>
      </div>
      {erro && <div className="pi-ia-aviso pi-ia-erro">{erro}</div>}
      {resposta && (
        <div className="pi-ia-resultado">
          <div className="pi-ia-metricas">
            <span>
              <b>Motor que respondeu:</b> {resposta.motorRespondido ?? "nenhum"}
              {resposta.modeloRespondido ? ` · ${resposta.modeloRespondido}` : ""}
            </span>
            <span>
              <b>Tempo total:</b> {resposta.ms} ms
            </span>
            <span>
              <b>Tokens:</b> {resposta.tokensEntrada} entrada · {resposta.tokensSaida} saída
            </span>
            <span>
              <b>Guardião:</b>{" "}
              {resposta.guardiao.entradaMascarada ? "entrada mascarada" : "sem dado pessoal na entrada"}
              {resposta.guardiao.piiSaida ? " · saída mascarada" : ""}
              {resposta.guardiao.moderacao
                ? ` · moderação ${resposta.guardiao.moderacao}`
                : " · moderação externa desligada"}
            </span>
          </div>
          <h3>Tentativas, na ordem</h3>
          <TabelaTentativas tentativas={resposta.tentativas} />
          <h3>Resposta</h3>
          <pre className="pi-ia-texto">{resposta.texto}</pre>
        </div>
      )}
    </section>
  );
}

function TabelaTentativas({ tentativas }: { tentativas: Tentativa[] }) {
  return (
    <table className="pi-ia-tabela">
      <thead>
        <tr>
          <th>Motor</th>
          <th>Modelo</th>
          <th>Resultado</th>
        </tr>
      </thead>
      <tbody>
        {tentativas.map((t, i) => (
          <tr key={`${t.motorId}-${i}`}>
            <td>{t.motor}</td>
            <td>
              <code>{t.modelo}</code>
            </td>
            <td>
              {t.ok ? (
                <span className="pi-ia-selo ok">Respondeu ({t.ms} ms)</span>
              ) : t.pulado ? (
                <span className="pi-ia-selo neutro">{t.pulado}</span>
              ) : (
                <span className="pi-ia-selo falha">{t.erro}</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ValidacaoReal() {
  const [relatorio, setRelatorio] = useState<Validacao | null>(null);
  const [rodando, setRodando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function rodar() {
    setRodando(true);
    setErro(null);
    try {
      const r = await api<{ relatorio: Validacao }>(`${BASE}/validar`, { metodo: "POST", corpo: {} });
      setRelatorio(r.relatorio);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    }
    setRodando(false);
  }

  return (
    <section className="pi-ia-painel">
      <p>
        Testa cada motor ligado com uma chamada real ao fornecedor e mostra o que aconteceu agora. Motor sem chave
        aparece como "sem credencial" e não entra na conta dos aprovados.
      </p>
      <div className="pi-ia-acoes">
        <button type="button" className="principal" onClick={() => void rodar()} disabled={rodando}>
          {rodando ? <RefreshCw size={14} className="girando" /> : <ShieldCheck size={14} />}{" "}
          {rodando ? "Testando os motores…" : "Rodar validação real"}
        </button>
      </div>
      {erro && <div className="pi-ia-aviso pi-ia-erro">{erro}</div>}
      {relatorio && (
        <>
          <div className="pi-ia-aviso">
            Em {quando(relatorio.em)}: {relatorio.aprovados} de {relatorio.testadosDeVerdade} testados responderam ·{" "}
            {relatorio.reprovados} com falha · {relatorio.semCredencial} sem credencial.
          </div>
          <table className="pi-ia-tabela">
            <thead>
              <tr>
                <th>Motor</th>
                <th>Modelo</th>
                <th>Resultado</th>
                <th>Tempo</th>
              </tr>
            </thead>
            <tbody>
              {relatorio.resultados.map((r) => (
                <tr key={r.motorId}>
                  <td>{r.motorId}</td>
                  <td>
                    <code>{r.modelo}</code>
                  </td>
                  <td>
                    {r.ok ? (
                      <span className="pi-ia-selo ok">Aprovado · "{r.resposta}"</span>
                    ) : (
                      <span className="pi-ia-selo falha">{r.erro}</span>
                    )}
                  </td>
                  <td>{r.ms ? `${r.ms} ms` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

function Historico() {
  const [mensagens, setMensagens] = useState<Mensagem[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const r = await api<{ mensagens: Mensagem[] }>(`${BASE}/historico?limite=50`);
      setMensagens(r.mensagens);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    }
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (erro) return <div className="pi-ia-aviso pi-ia-erro">{erro}</div>;
  if (!mensagens) return <div className="pi-ia-aviso">Carregando histórico…</div>;
  if (!mensagens.length) return <div className="pi-ia-aviso">Nenhuma mensagem ainda. Use o Playground.</div>;
  return (
    <section className="pi-ia-painel">
      <div className="pi-ia-acoes">
        <button type="button" onClick={() => void carregar()}>
          <RefreshCw size={14} /> Atualizar
        </button>
      </div>
      <table className="pi-ia-tabela">
        <thead>
          <tr>
            <th>Quando</th>
            <th>Quem</th>
            <th>Pedido</th>
            <th>Motor que respondeu</th>
            <th>Tempo</th>
            <th>Falhas antes</th>
          </tr>
        </thead>
        <tbody>
          {mensagens.map((m) => (
            <tr key={m.id}>
              <td>{quando(m.em)}</td>
              <td>{m.autor}</td>
              <td title={m.prompt}>
                {m.prompt.slice(0, 90)}
                {m.prompt.length > 90 ? "…" : ""}
              </td>
              <td>
                <span className={`pi-ia-selo ${m.motorRespondido ? "ok" : "falha"}`}>
                  {m.motorRespondido ? `${m.motorRespondido} · ${m.modeloRespondido}` : "nenhum"}
                </span>
              </td>
              <td>{m.ms} ms</td>
              <td>
                {m.tentativas
                  .filter((t) => !t.ok && !t.pulado)
                  .map((t) => t.motorId)
                  .join(", ") || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Guardiao() {
  const [texto, setTexto] = useState(
    "Orçamento para João da Silva (CPF: 028.941.871-00, telefone 65 99876-5432, e-mail joao@exemplo.com.br). Custo do lote: R$ 180.000,00.",
  );
  const [r, setR] = useState<{ mascarado: string; achados: string[]; temDadoPessoal: boolean } | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function testar() {
    try {
      const res = await api<{ mascarado: string; achados: string[]; temDadoPessoal: boolean }>(`${BASE}/guardiao`, {
        metodo: "POST",
        corpo: { texto },
      });
      setR(res);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <section className="pi-ia-painel">
      <p>
        <Activity size={14} /> Antes de qualquer motor externo receber o texto, o guardião mascara CPF, CNPJ, e-mail e
        telefone. A resposta também passa por ele antes de chegar ao cliente. Quando o moderador do grupo (Qwen3Guard)
        está ligado no servidor, ele também avalia a entrada e a saída.
      </p>
      <label>
        Texto de teste
        <textarea rows={4} value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <div className="pi-ia-acoes">
        <button type="button" className="principal" onClick={() => void testar()}>
          Ver como sai para o motor
        </button>
      </div>
      {erro && <div className="pi-ia-aviso pi-ia-erro">{erro}</div>}
      {r && (
        <>
          <p>
            {r.temDadoPessoal
              ? `Dado pessoal encontrado (${r.achados.join(", ")}) — o motor recebe o texto abaixo.`
              : "Nenhum dado pessoal encontrado."}
          </p>
          <pre className="pi-ia-texto">{r.mascarado}</pre>
        </>
      )}
    </section>
  );
}
