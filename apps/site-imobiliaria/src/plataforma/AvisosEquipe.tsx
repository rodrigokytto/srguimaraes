import { BellRing, CheckCircle2, Circle, Link2, QrCode, Save, Send, Smartphone } from "lucide-react";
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
          // Sem endereço, o WhatsApp fica desligado; com endereço, vale o servidor informado.
          waha: url.trim() ? { url: url.trim(), sessao: sessao.trim() || "default", chave: chave || undefined } : null,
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
      <fieldset id="avisos-passo-1">
        <legend>1. Quem recebe os avisos</legend>
        <label className="inteiro">
          WhatsApp da equipe, com DDI e DDD (um por linha, ex.: 5565999990000)
          <textarea rows={2} value={numeros} onChange={(e) => setNumeros(e.target.value)} />
        </label>
        <label className="inteiro">
          E-mails da equipe (um por linha)
          <textarea rows={2} value={emails} onChange={(e) => setEmails(e.target.value)} />
        </label>
      </fieldset>
      <fieldset id="avisos-passo-2">
        <legend>2. WhatsApp que envia (Servidor Kytto da empresa)</legend>
        {v.waha?.doServidor ? (
          <p className="avisos-ok inteiro">
            Servidor Kytto da empresa já configurado ({v.waha.url}, sessão {v.waha.sessao}). Não precisa preencher nada
            aqui: vá direto ao passo 3 e gere o QR code com o celular do número dedicado.
          </p>
        ) : (
          <>
            <p className="grupo-ajuda inteiro">
              Use um número de WhatsApp dedicado da empresa, só para estes avisos. Informe o endereço e a chave do
              Servidor Kytto, salve e, no passo 3, conecte o celular desse número pelo QR code.
            </p>
            <label className="inteiro">
              Endereço do Servidor Kytto (HTTPS)
              <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
            </label>
            <label>
              Nome da sessão no Servidor Kytto
              <input value={sessao} onChange={(e) => setSessao(e.target.value)} />
            </label>
            <label>
              Chave de acesso do Servidor Kytto {v.waha?.chaveGuardada ? "(guardada: deixe em branco para manter)" : ""}
              <input
                type="password"
                value={chave}
                onChange={(e) => setChave(e.target.value)}
                autoComplete="new-password"
              />
            </label>
          </>
        )}
      </fieldset>
      <fieldset>
        <legend>E-mail que envia (opcional)</legend>
        <label className="inteiro avisos-check">
          <input type="checkbox" checked={usarSmtp} onChange={(e) => setUsarSmtp(e.target.checked)} /> Enviar também por
          e-mail (SMTP)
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
      </fieldset>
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

function PainelWaha({ pronto }: { pronto: boolean }) {
  const [w, setW] = useState<Waha | null>(null),
    [ocupado, setOcupado] = useState<string | null>(null),
    [erro, setErro] = useState(""),
    [numero, setNumero] = useState("");
  const chamar = async (acao: "status" | "qr" | "codigo") => {
    setErro("");
    setOcupado(acao);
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
      setOcupado(null);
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
      {!pronto && (
        <p className="grupo-aviso">
          Preencha e salve o passo 2 (endereço e chave do Servidor Kytto) para gerar o QR code.
        </p>
      )}
      <div className="grupo-acoes">
        <button type="button" className="plat-botao" disabled={!pronto || !!ocupado} onClick={() => chamar("qr")}>
          <QrCode aria-hidden="true" /> {ocupado === "qr" ? "Gerando QR code…" : "Gerar QR code"}
        </button>
        <button
          type="button"
          className="plat-botao sec"
          disabled={!pronto || !!ocupado}
          onClick={() => chamar("status")}
        >
          <Link2 aria-hidden="true" /> {ocupado === "status" ? "Conferindo…" : "Conferir conexão"}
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
            No celular do número dedicado: WhatsApp → Aparelhos conectados → Conectar aparelho → aponte para o QR code.
            O código se renova sozinho a cada 20 segundos.
          </figcaption>
        </figure>
      )}
      <div className="grupo-form avisos-form">
        <label>
          Sem câmera? Número do WhatsApp que envia (DDI + DDD)
          <input
            inputMode="numeric"
            value={numero}
            onChange={(e) => setNumero(e.target.value)}
            placeholder="5565…"
            disabled={!pronto}
          />
        </label>
        <div className="grupo-acoes">
          <button
            type="button"
            className="plat-botao sec"
            disabled={!pronto || !!ocupado || numero.replace(/\D/g, "").length < 12}
            onClick={() => chamar("codigo")}
          >
            <Smartphone aria-hidden="true" /> {ocupado === "codigo" ? "Gerando…" : "Gerar código de pareamento"}
          </button>
        </div>
        {w?.codigo && (
          <p role="status" className="grupo-aviso inteiro">
            Código: <strong>{w.codigo}</strong> · no celular: Aparelhos conectados → Conectar aparelho → Conectar com
            número de telefone.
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
    () => (pode ? api.leiloes.mercado.avisos.consultar.query({ site: SITE }).catch(() => null) : Promise.resolve(null)),
    [pode],
  );
  const [v, setV] = useState<Visao | null>(null),
    [confirmar, setConfirmar] = useState(false),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [resultado, setResultado] = useState(""),
    [testeOk, setTesteOk] = useState(false);
  // Link direto (/plataforma/integracoes#whatsapp-waha): rola até a seção quando ela carrega.
  useEffect(() => {
    if (v && window.location.hash === "#whatsapp-waha") document.getElementById("whatsapp-waha")?.scrollIntoView();
  }, [v]);
  useEffect(() => {
    if (r.dados) setV(r.dados);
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
  const semCanal = !v.canaisProntos.length;
  const passos = [
    { feito: v.emails.length + v.whatsapp.length > 0, texto: "Quem recebe: números e e-mails da equipe", ancora: 1 },
    {
      feito: !!v.waha?.chaveGuardada || !!v.smtp?.senhaGuardada,
      texto: "Configurar o canal: e-mail ou WhatsApp",
      ancora: 2,
    },
    // Só a própria tela sabe que o teste chegou; depois de ligado, o passo já foi cumprido.
    { feito: testeOk || v.ligado, texto: "Enviar teste (QR code somente para WhatsApp)", ancora: 3 },
    { feito: v.ligado, texto: "Ligar os avisos diários", ancora: 4 },
  ];
  return (
    <section id="whatsapp-waha" className="grupo-cartao avisos-equipe" aria-labelledby="avisos-titulo">
      <div className="grupo-topo">
        <div>
          <span className="grupo-eyebrow">Avisos internos da equipe</span>
          <h2 id="avisos-titulo">
            <BellRing aria-hidden="true" className="avisos-ico" /> WhatsApp interno (Servidor Kytto) e e-mail da equipe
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
            <a href={`#avisos-passo-${p.ancora}`}>
              {p.feito ? <CheckCircle2 aria-hidden="true" /> : <Circle aria-hidden="true" />} {p.texto}
            </a>
          </li>
        ))}
      </ol>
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
      <Formulario
        key={v.atualizadoEm ?? "novo"}
        v={v}
        aoSalvar={(n) => {
          setV(n);
          setTesteOk(false);
          setErro("");
          setResultado(
            n.canaisProntos.includes("email")
              ? "Configuração salva. O e-mail está pronto para testar no passo 3; não precisa de QR code. Salvar não envia mensagens."
              : n.smtp?.senhaGuardada && !n.emails.length
                ? "Configuração e senha salvas. Para testar o e-mail, informe um destinatário da equipe no passo 1 e salve novamente. Não precisa gerar outra senha."
                : "Configuração salva. Complete um canal para testar no passo 3. O QR code é necessário somente para WhatsApp.",
          );
        }}
      />
      <div className="avisos-bloco" id="avisos-passo-3">
        <h3>3. Enviar um teste do canal configurado</h3>
        <p className="grupo-ajuda">
          E-mail não precisa de QR code. O teste envia somente aos destinatários salvos e não liga os avisos diários.
        </p>
        <PainelWaha pronto={!!v.waha?.chaveGuardada} />
        <div className="grupo-acoes">
          <button type="button" className="plat-botao sec" disabled={ocupado || semCanal} onClick={testar}>
            <Send aria-hidden="true" /> Enviar teste
          </button>
        </div>
        {semCanal && (
          <p className="grupo-ajuda">
            O teste libera quando houver ao menos um canal completo: números da equipe + Servidor Kytto salvos (ou
            e-mails + SMTP).
          </p>
        )}
      </div>
      <div className="avisos-bloco" id="avisos-passo-4">
        <h3>4. Ligar os avisos diários</h3>
        <div className="grupo-acoes">
          {v.ligado ? (
            <button type="button" className="plat-botao sec" disabled={ocupado} onClick={() => ligar(false)}>
              Desligar avisos
            </button>
          ) : (
            !confirmar && (
              <button type="button" className="plat-botao" disabled={semCanal} onClick={() => setConfirmar(true)}>
                Ligar avisos
              </button>
            )
          )}
        </div>
        {semCanal && !v.ligado && (
          <p className="grupo-ajuda">Libera depois que um canal estiver completo (passos 1 a 3).</p>
        )}
        {confirmar && !v.ligado && (
          <div className="coletas-confirmacao">
            <p>
              Ao ligar, o resumo das 6h20 e os alertas das fontes passam a ser enviados todo dia para os canais prontos.
            </p>
            <div className="grupo-acoes">
              <button type="button" className="plat-botao" disabled={ocupado || semCanal} onClick={() => ligar(true)}>
                <CheckCircle2 aria-hidden="true" /> Confirmar: ligar avisos
              </button>
              <button type="button" className="plat-botao sec" onClick={() => setConfirmar(false)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/** Resumo curto para outras telas: estado dos avisos e atalho para a configuração em Integrações. */
export function ResumoAvisos() {
  const ambiente = useAmbiente(),
    pode = temPermissao(ambiente, "integracoes.verificar");
  const r = useCarregar(
    () => (pode ? api.leiloes.mercado.avisos.consultar.query({ site: SITE }).catch(() => null) : Promise.resolve(null)),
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
