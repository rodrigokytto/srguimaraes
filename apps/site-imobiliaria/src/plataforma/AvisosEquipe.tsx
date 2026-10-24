import { BellRing, CheckCircle2, Circle, Link2, QrCode, RefreshCw, Save, Send, Smartphone } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./grupo.css";
import "./mercado-diario.css";

/*
 * Avisos à equipe, configurados aqui: e-mails e WhatsApps da equipe, SMTP, servidor WAHA (pareamento do
 * aparelho por QR code ou código) e a chave geral. Chave do WAHA e senha do SMTP são só de escrita: depois de
 * salvas, a tela só mostra "guardada". WhatsApp pelo WAHA é só para a equipe, nunca para cliente.
 */

type Visao = Awaited<ReturnType<typeof api.leiloes.mercado.avisos.consultar.query>>;
type Waha = Awaited<ReturnType<typeof api.leiloes.mercado.avisos.waha.mutate>>;
const lista = (s: string) =>
  s
    .split(/[\n,;]+/)
    .map((x) => x.trim())
    .filter(Boolean);
const STATUS: Record<string, string> = {
  WORKING: "Conectado",
  SCAN_QR_CODE: "Aguardando pareamento (QR code)",
  STARTING: "Iniciando…",
  STOPPED: "Parado",
  FAILED: "Falhou",
  INEXISTENTE: "Sessão não criada",
  PASSKEY_REQUIRED: "Pede chave de acesso no aparelho",
  STOPPED_BY_USER: "Parado",
  OFFLINE: "Sem conexão",
  DESCONHECIDO: "Situação desconhecida no servidor",
};
const traduzir = (s: string) => STATUS[s] ?? "Situação desconhecida no servidor";

function Formulario({ v, aoSalvar }: { v: Visao; aoSalvar: (n: Visao) => void }) {
  const [emails, setEmails] = useState(v.emails.join("\n")),
    [numeros, setNumeros] = useState(v.whatsapp.join("\n")),
    [usarSmtp, setUsarSmtp] = useState(!!v.smtp),
    [host, setHost] = useState(v.smtp?.host ?? "smtp.gmail.com"),
    [porta, setPorta] = useState(String(v.smtp?.porta ?? 465)),
    [usuario, setUsuario] = useState(v.smtp?.usuario ?? ""),
    [remetente, setRemetente] = useState(v.smtp?.remetente ?? ""),
    [senha, setSenha] = useState(""),
    [usarWaha, setUsarWaha] = useState(!!v.waha),
    [url, setUrl] = useState(v.waha?.url ?? ""),
    [sessao, setSessao] = useState(v.waha?.sessao ?? "default"),
    [chave, setChave] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setErro("");
    setOcupado(true);
    try {
      const n = await api.leiloes.mercado.avisos.salvar.mutate({
        site: SITE,
        config: {
          emails: lista(emails),
          whatsapp: lista(numeros),
          smtp: usarSmtp
            ? {
                host: host.trim(),
                porta: Number(porta) || 465,
                usuario: usuario.trim(),
                remetente: remetente.trim(),
                senha: senha || undefined,
              }
            : null,
          waha: usarWaha ? { url: url.trim(), sessao: sessao.trim() || "default", chave: chave || undefined } : null,
        },
      });
      setSenha("");
      setChave("");
      aoSalvar(n);
    } catch (x) {
      setErro(mensagemErro(x));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <form className="grupo-form avisos-form" onSubmit={salvar}>
      <label className="inteiro">
        E-mails da equipe (um por linha)
        <textarea rows={3} value={emails} onChange={(e) => setEmails(e.target.value)} />
      </label>
      <label className="inteiro">
        WhatsApp da equipe, com DDI e DDD (um por linha, ex.: 5565999990000)
        <textarea
          rows={2}
          value={numeros}
          onChange={(e) => setNumeros(e.target.value)}
          placeholder="Pode deixar em branco por enquanto"
        />
      </label>
      <label className="inteiro avisos-check">
        <input type="checkbox" checked={usarSmtp} onChange={(e) => setUsarSmtp(e.target.checked)} /> Enviar por e-mail
        (SMTP)
      </label>
      {usarSmtp && (
        <>
          <label>
            Servidor SMTP
            <input value={host} onChange={(e) => setHost(e.target.value)} required />
          </label>
          <label>
            Porta (TLS direto)
            <input inputMode="numeric" value={porta} onChange={(e) => setPorta(e.target.value)} />
          </label>
          <label>
            Usuário
            <input value={usuario} onChange={(e) => setUsuario(e.target.value)} required autoComplete="off" />
          </label>
          <label>
            Remetente
            <input type="email" value={remetente} onChange={(e) => setRemetente(e.target.value)} required />
          </label>
          <label className="inteiro">
            Senha de app {v.smtp?.senhaGuardada ? "(guardada: deixe em branco para manter)" : ""}
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="new-password"
            />
          </label>
        </>
      )}
      <label className="inteiro avisos-check">
        <input type="checkbox" checked={usarWaha} onChange={(e) => setUsarWaha(e.target.checked)} /> Enviar por WhatsApp
        (WAHA da empresa)
      </label>
      {usarWaha && (
        <>
          <label className="inteiro">
            Endereço do WAHA (HTTPS)
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} required placeholder="https://…" />
          </label>
          <label>
            Nome da sessão no WAHA
            <input value={sessao} onChange={(e) => setSessao(e.target.value)} />
          </label>
          <label>
            Chave de acesso do WAHA {v.waha?.chaveGuardada ? "(guardada)" : ""}
            <input
              type="password"
              value={chave}
              onChange={(e) => setChave(e.target.value)}
              autoComplete="new-password"
            />
          </label>
        </>
      )}
      {!v.cofreDisponivel && (
        <p role="alert" className="grupo-erro inteiro">
          O serviço está sem o segredo do painel: senhas e chaves não podem ser guardadas.
        </p>
      )}
      <div className="grupo-acoes inteiro">
        <button type="submit" className="plat-botao" disabled={ocupado}>
          <Save aria-hidden="true" /> {ocupado ? "Salvando…" : "Salvar configuração"}
        </button>
      </div>
      {erro && (
        <p role="alert" className="grupo-erro inteiro">
          {erro}
        </p>
      )}
    </form>
  );
}

function PainelWaha() {
  const [w, setW] = useState<Waha | null>(null),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [numero, setNumero] = useState("");
  const chamar = async (acao: "status" | "iniciar" | "qr" | "codigo") => {
    setErro("");
    setOcupado(true);
    try {
      setW(
        await api.leiloes.mercado.avisos.waha.mutate({
          site: SITE,
          acao,
          numero: acao === "codigo" ? numero : undefined,
        }),
      );
    } catch (x) {
      setErro(mensagemErro(x));
    } finally {
      setOcupado(false);
    }
  };
  // Enquanto espera o pareamento, renova o QR a cada 20 s (o WhatsApp troca o código).
  // biome-ignore lint/correctness/useExhaustiveDependencies: renova a partir do último estado, não de chamar
  useEffect(() => {
    if (w?.status !== "SCAN_QR_CODE" || !w.qr) return;
    const t = setTimeout(() => void chamar("qr"), 20_000);
    return () => clearTimeout(t);
  }, [w]);
  return (
    <div className="avisos-waha">
      <div className="grupo-acoes">
        <button type="button" className="plat-botao sec" disabled={ocupado} onClick={() => chamar("status")}>
          <Link2 aria-hidden="true" /> Conferir conexão
        </button>
        <button type="button" className="plat-botao sec" disabled={ocupado} onClick={() => chamar("iniciar")}>
          <RefreshCw aria-hidden="true" /> Iniciar sessão
        </button>
        <button type="button" className="plat-botao sec" disabled={ocupado} onClick={() => chamar("qr")}>
          <QrCode aria-hidden="true" /> Parear por QR code
        </button>
      </div>
      {w && (
        <p role="status" className="grupo-ajuda">
          WhatsApp:{" "}
          <span
            className={`grupo-status ${w.status === "WORKING" ? "validada" : w.status === "FAILED" ? "falha" : "pendente"}`}
          >
            {traduzir(w.status)}
          </span>
          {w.conectadoComo ? ` · aparelho ${w.conectadoComo}` : ""}
          {w.detalhe ? ` · ${w.detalhe}` : ""}
        </p>
      )}
      {w?.qr && (
        <figure className="avisos-qr">
          <img src={w.qr} alt="QR code para parear o WhatsApp da empresa" width={240} height={240} />
          <figcaption className="grupo-ajuda">
            No celular do número dedicado: WhatsApp → Aparelhos conectados → Conectar aparelho. O código se renova
            sozinho a cada 20 segundos.
          </figcaption>
        </figure>
      )}
      <div className="grupo-form avisos-form">
        <label>
          Ou parear por código: número do aparelho (DDI + DDD)
          <input inputMode="numeric" value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="5565…" />
        </label>
        <div className="grupo-acoes">
          <button
            type="button"
            className="plat-botao sec"
            disabled={ocupado || numero.replace(/\D/g, "").length < 12}
            onClick={() => chamar("codigo")}
          >
            <Smartphone aria-hidden="true" /> Gerar código
          </button>
        </div>
        {w?.codigo && (
          <p role="status" className="grupo-aviso inteiro">
            Código: <strong>{w.codigo}</strong> · no celular: Aparelhos conectados → Conectar com número de telefone.
          </p>
        )}
      </div>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
    </div>
  );
}

export function AvisosEquipe() {
  const ambiente = useAmbiente(),
    pode = temPermissao(ambiente, "integracoes.verificar");
  const r = useCarregar(
    () => (pode ? api.leiloes.mercado.avisos.consultar.query({ site: SITE }) : Promise.resolve(null)),
    [pode],
  );
  const [v, setV] = useState<Visao | null>(null),
    [confirmar, setConfirmar] = useState(false),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [resultado, setResultado] = useState(""),
    [testeOk, setTesteOk] = useState(false),
    [abrirCanais, setAbrirCanais] = useState<boolean | null>(null);
  // Link direto (/plataforma/integracoes#whatsapp-waha): rola até a seção quando ela carrega.
  useEffect(() => {
    if (v && window.location.hash === "#whatsapp-waha") document.getElementById("whatsapp-waha")?.scrollIntoView();
  }, [v]);
  useEffect(() => {
    if (r.dados) {
      setV(r.dados);
      // Aberto na primeira vez se ainda não há canal pronto; depois, quem decide é a pessoa.
      setAbrirCanais((a) => a ?? !r.dados!.canaisProntos.length);
    }
  }, [r.dados]);
  if (!pode) return null;
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!v) return <Carregando texto="Lendo a configuração dos avisos…" />;
  const ligar = async (ligado: boolean) => {
    setErro("");
    setOcupado(true);
    try {
      setV(await api.leiloes.mercado.avisos.ligar.mutate({ site: SITE, ligado, confirmado: true }));
      setConfirmar(false);
    } catch (x) {
      setErro(mensagemErro(x));
    } finally {
      setOcupado(false);
    }
  };
  const testar = async () => {
    setErro("");
    setResultado("");
    setOcupado(true);
    try {
      const rs = await api.leiloes.mercado.avisos.testar.mutate({ site: SITE, confirmado: true });
      setTesteOk(rs.some((x) => x.ok));
      setResultado(
        rs
          .map((x) => `${x.canal === "email" ? "E-mail" : "WhatsApp"}: ${x.ok ? "enviado" : "falhou"} · ${x.detalhe}`)
          .join(" | "),
      );
    } catch (x) {
      setErro(mensagemErro(x));
    } finally {
      setOcupado(false);
    }
  };
  const passos = [
    { feito: v.emails.length + v.whatsapp.length > 0, texto: "Cadastrar os e-mails e números de WhatsApp da equipe" },
    { feito: v.canaisProntos.length > 0, texto: "Informar o servidor WAHA e/ou o e-mail de envio" },
    // Só a própria tela sabe que o teste chegou; depois de ligado, o passo já foi cumprido.
    { feito: testeOk || v.ligado, texto: "Parear o aparelho e enviar um teste" },
    { feito: v.ligado, texto: "Ligar os avisos diários" },
  ];
  return (
    <section id="whatsapp-waha" className="grupo-cartao avisos-equipe" aria-labelledby="avisos-titulo">
      <div className="grupo-topo">
        <div>
          <span className="grupo-eyebrow">Avisos internos da equipe</span>
          <h2 id="avisos-titulo">
            <BellRing aria-hidden="true" className="avisos-ico" /> WhatsApp interno (WAHA) e e-mail da equipe
          </h2>
        </div>
        <span className={`grupo-status ${v.ligado ? "validada" : "pendente"}`}>
          {v.ligado ? "Avisos ligados" : "Avisos desligados"}
        </span>
      </div>
      <p className="grupo-ajuda">
        Resumo diário do mercado e alertas das fontes, enviados só para a equipe (nunca para clientes). Canais prontos:{" "}
        <strong>
          {v.canaisProntos.length
            ? v.canaisProntos.map((c) => (c === "email" ? "e-mail" : "WhatsApp")).join(" e ")
            : "nenhum"}
        </strong>
        .
        {v.atualizadoEm
          ? ` Atualizado em ${new Date(v.atualizadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}.`
          : ""}
        {v.origem === "ambiente"
          ? " Em uso: variáveis do serviço; salvar aqui passa a valer a configuração da tela."
          : ""}
      </p>
      <ol className="avisos-passos" aria-label="Como ativar">
        {passos.map((p) => (
          <li key={p.texto} className={p.feito ? "feito" : ""}>
            {p.feito ? <CheckCircle2 aria-hidden="true" /> : <Circle aria-hidden="true" />} {p.texto}
          </li>
        ))}
      </ol>
      <div className="grupo-acoes">
        {v.ligado ? (
          <button type="button" className="plat-botao sec" disabled={ocupado} onClick={() => ligar(false)}>
            Desligar avisos
          </button>
        ) : (
          !confirmar && (
            <button
              type="button"
              className="plat-botao"
              disabled={!v.canaisProntos.length}
              onClick={() => setConfirmar(true)}
            >
              Ligar avisos
            </button>
          )
        )}
        <button type="button" className="plat-botao sec" disabled={ocupado || !v.canaisProntos.length} onClick={testar}>
          <Send aria-hidden="true" /> Enviar teste
        </button>
      </div>
      {confirmar && !v.ligado && (
        <div className="coletas-confirmacao">
          <p>
            Ao ligar, o resumo das 6h20 e os alertas das fontes passam a ser enviados todo dia para os canais prontos.
          </p>
          <div className="grupo-acoes">
            <button
              type="button"
              className="plat-botao"
              disabled={ocupado || !v.canaisProntos.length}
              onClick={() => ligar(true)}
            >
              <CheckCircle2 aria-hidden="true" /> Confirmar: ligar avisos
            </button>
            <button type="button" className="plat-botao sec" onClick={() => setConfirmar(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
      {resultado && (
        <p role="status" className="avisos-ok">
          {resultado}
        </p>
      )}
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      <details
        className="avisos-detalhes"
        open={!!abrirCanais}
        onToggle={(e) => setAbrirCanais((e.target as HTMLDetailsElement).open)}
      >
        <summary>Configurar canais (e-mail, WhatsApp e WAHA)</summary>
        <Formulario
          key={v.atualizadoEm ?? "novo"}
          v={v}
          aoSalvar={(n) => {
            setV(n);
            setResultado("Configuração salva. Nada é enviado enquanto os avisos estiverem desligados.");
          }}
        />
      </details>
      {v.waha && (
        <details className="avisos-detalhes">
          <summary>Conexão do WhatsApp (WAHA): status, QR code e código de pareamento</summary>
          <PainelWaha />
        </details>
      )}
    </section>
  );
}

/** Resumo curto para outras telas: estado dos avisos e atalho para a configuração em Integrações. */
export function ResumoAvisos() {
  const ambiente = useAmbiente(),
    pode = temPermissao(ambiente, "integracoes.verificar");
  const r = useCarregar(
    () => (pode ? api.leiloes.mercado.avisos.consultar.query({ site: SITE }) : Promise.resolve(null)),
    [pode],
  );
  if (!pode || !r.dados) return null;
  const v = r.dados;
  return (
    <p className={v.ligado ? "mdi-aviso" : "mdi-vazio"}>
      <BellRing aria-hidden="true" className="mdi-ico" /> Avisos à equipe:{" "}
      <strong>{v.ligado ? "ligados" : "desligados"}</strong> · canais prontos:{" "}
      {v.canaisProntos.length
        ? v.canaisProntos.map((c) => (c === "email" ? "e-mail" : "WhatsApp")).join(" e ")
        : "nenhum"}{" "}
      · <Link to="/plataforma/integracoes#whatsapp-waha">configurar em Integrações</Link>
    </p>
  );
}
