import {
  Activity,
  BellRing,
  CheckCircle2,
  Circle,
  Link2,
  QrCode,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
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
 * aparelho por QR code ou código), regras de alertas operacionais (Certificado A1 do cofre fiscal, índices
 * de construção gravados em banco e pedidos LGPD gravados em banco) e a chave geral. Chave do WAHA e senha
 * do SMTP são só de escrita: depois de salvas, a tela só mostra "guardada". WhatsApp pelo WAHA é só para
 * destinatários cadastrados da equipe, nunca para cliente, sem número ou texto livres e sem dados pessoais.
 */

type Visao = Awaited<ReturnType<typeof api.leiloes.mercado.avisos.consultar.query>>;
type Waha = Awaited<ReturnType<typeof api.leiloes.mercado.avisos.waha.mutate>>;
type RespostaUltimosAlertas = Awaited<ReturnType<typeof api.leiloes.mercado.avisos.ultimosAlertas.query>>;
type AlertaRegistrado = RespostaUltimosAlertas["itens"][number];
type AvaliacaoAlertas = Awaited<ReturnType<typeof api.leiloes.mercado.avisos.avaliarAlertas.mutate>>;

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

const ROTULO_CATEGORIA: Record<AlertaRegistrado["categoria"], string> = {
  certificado_a1: "Certificado A1 (Cofre Fiscal)",
  indices_construcao: "Índices de construção (Banco)",
  pedido_lgpd: "Pedido LGPD (Banco)",
};

const ROTULO_ENTREGA: Record<AlertaRegistrado["statusEntrega"], { texto: string; classe: string }> = {
  entregue: { texto: "Entregue (confirmado pelo WAHA)", classe: "validada" },
  falhou: { texto: "Entrega não confirmada", classe: "falha" },
  desligado: { texto: "Registrado (avisos desligados)", classe: "pendente" },
  sem_canal: { texto: "Registrado (sem canal pronto)", classe: "pendente" },
};

function Formulario({ v, aoSalvar }: { v: Visao; aoSalvar: (n: Visao) => void }) {
  const regras = v.regrasAlertas ?? {
    certificadoA1: { ativo: true, diasAntecedencia: 30 },
    indicesConstrucao: { ativo: true, limiarVariacaoPct: 0.5 },
    pedidosLgpd: { ativo: true, diasPrazoAlerta: 15 },
  };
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
    [certAtivo, setCertAtivo] = useState(regras.certificadoA1.ativo),
    [certDias, setCertDias] = useState(String(regras.certificadoA1.diasAntecedencia)),
    [indAtivo, setIndAtivo] = useState(regras.indicesConstrucao.ativo),
    [indLimiar, setIndLimiar] = useState(String(regras.indicesConstrucao.limiarVariacaoPct)),
    [lgpdAtivo, setLgpdAtivo] = useState(regras.pedidosLgpd.ativo),
    [lgpdDias, setLgpdDias] = useState(String(regras.pedidosLgpd.diasPrazoAlerta)),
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
          regrasAlertas: {
            certificadoA1: {
              ativo: certAtivo,
              diasAntecedencia: Math.max(1, Math.min(90, Math.round(Number(certDias) || 30))),
            },
            indicesConstrucao: {
              ativo: indAtivo,
              limiarVariacaoPct: Math.max(0.05, Math.min(50, Number(String(indLimiar).replace(",", ".")) || 0.5)),
            },
            pedidosLgpd: {
              ativo: lgpdAtivo,
              diasPrazoAlerta: Math.max(1, Math.min(15, Math.round(Number(lgpdDias) || 15))),
            },
          },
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
        <legend>Regras de alertas operacionais da equipe (fontes reais)</legend>
        <p className="grupo-ajuda inteiro">
          Os alertas operacionais usam apenas os destinatários da equipe cadastrados no passo 1, sem número ou texto
          livres e sem dados pessoais na mensagem. O status só fica como entregue quando o WAHA confirma a entrega.
        </p>
        <label className="avisos-check">
          <input type="checkbox" checked={certAtivo} onChange={(e) => setCertAtivo(e.target.checked)} /> Alertar
          vencimento real do Certificado Digital A1 (lido do cofre fiscal)
        </label>
        <label>
          Antecedência do alerta do Certificado A1 (dias)
          <input
            inputMode="numeric"
            value={certDias}
            onChange={(e) => setCertDias(e.target.value)}
            disabled={!certAtivo}
          />
        </label>
        <label className="avisos-check">
          <input type="checkbox" checked={indAtivo} onChange={(e) => setIndAtivo(e.target.checked)} /> Alertar oscilação
          dos índices de construção gravados em banco (INCC BACEN SGS 189, CUB-MT e SINAPI)
        </label>
        <label>
          Limiar de variação mensal dos índices (%)
          <input
            inputMode="decimal"
            value={indLimiar}
            onChange={(e) => setIndLimiar(e.target.value)}
            disabled={!indAtivo}
          />
        </label>
        <label className="avisos-check">
          <input type="checkbox" checked={lgpdAtivo} onChange={(e) => setLgpdAtivo(e.target.checked)} /> Alertar pedidos
          LGPD em aberto gravados em banco (somente protocolo, sem dados pessoais)
        </label>
        <label>
          Prazo legal de alerta LGPD (dias)
          <input
            inputMode="numeric"
            value={lgpdDias}
            onChange={(e) => setLgpdDias(e.target.value)}
            disabled={!lgpdAtivo}
          />
        </label>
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
    () => (pode ? api.leiloes.mercado.avisos.consultar.query({ site: SITE }) : Promise.resolve(null)),
    [pode],
  );
  const rAlertas = useCarregar(
    () => (pode ? api.leiloes.mercado.avisos.ultimosAlertas.query({ site: SITE, limite: 10 }) : Promise.resolve(null)),
    [pode],
  );
  const [v, setV] = useState<Visao | null>(null),
    [alertas, setAlertas] = useState<AlertaRegistrado[]>([]),
    [avaliacao, setAvaliacao] = useState<AvaliacaoAlertas | null>(null),
    [confirmar, setConfirmar] = useState(false),
    [ocupado, setOcupado] = useState(false),
    [avaliando, setAvaliando] = useState(false),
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
  useEffect(() => {
    if (rAlertas.dados) setAlertas(rAlertas.dados.itens);
  }, [rAlertas.dados]);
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
  const avaliarFontes = async () => {
    setErro("");
    setAvaliando(true);
    try {
      const res = await api.leiloes.mercado.avisos.avaliarAlertas.mutate({ site: SITE, confirmado: true });
      setAvaliacao(res);
      setAlertas(res.ultimosAlertas);
    } catch (x) {
      setErro(mensagemErro(x));
    } finally {
      setAvaliando(false);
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
        Resumo diário do mercado e alertas operacionais (Certificado A1 do cofre fiscal, índices de construção e pedidos
        LGPD gravados em banco), enviados só para a equipe cadastrada (nunca para clientes, sem texto livre e sem dados
        pessoais). Canais prontos:{" "}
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
              Ao ligar, o resumo das 6h20 e os alertas operacionais passam a ser enviados para os destinatários
              cadastrados da equipe nos canais prontos.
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
      <div className="avisos-bloco" id="avisos-passo-5">
        <h3>5. Verificação das fontes reais e últimos alertas da equipe</h3>
        <p className="grupo-ajuda">
          Avalia a validade real do Certificado Digital A1 no cofre fiscal, os índices de construção gravados em banco
          (INCC BACEN SGS 189, CUB-MT e SINAPI) e os pedidos LGPD gravados em banco. Nenhum dado pessoal é incluído nas
          mensagens e o status só marca entregue quando o WAHA confirma o recebimento.
        </p>
        <div className="grupo-acoes">
          <button type="button" className="plat-botao sec" disabled={avaliando} onClick={avaliarFontes}>
            <Activity aria-hidden="true" /> {avaliando ? "Avaliando fontes reais…" : "Avaliar fontes reais agora"}
          </button>
        </div>
        {avaliacao && (
          <div className="avisos-ok" style={{ marginTop: 10 }}>
            <strong>
              Diagnóstico das fontes reais ({new Date(avaliacao.avaliadoEm).toLocaleTimeString("pt-BR")}):
            </strong>
            <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
              <li>
                Certificado A1 (cofre fiscal):{" "}
                {avaliacao.fontes.certificadoA1.situacao !== "ausente"
                  ? `${avaliacao.fontes.certificadoA1.situacao} · ${avaliacao.fontes.certificadoA1.diasParaVencer ?? 0} dia(s) para vencer`
                  : "ausente no cofre fiscal"}
              </li>
              <li>
                Índices de construção em banco:{" "}
                {[
                  avaliacao.fontes.indicesConstrucao.incc
                    ? `INCC ${avaliacao.fontes.indicesConstrucao.incc.referencia} (${avaliacao.fontes.indicesConstrucao.incc.variacaoMensalPct}%)`
                    : null,
                  avaliacao.fontes.indicesConstrucao.cubMt
                    ? `CUB-MT ${avaliacao.fontes.indicesConstrucao.cubMt.referencia} (${avaliacao.fontes.indicesConstrucao.cubMt.variacaoMensalPct}%)`
                    : null,
                  avaliacao.fontes.indicesConstrucao.sinapi
                    ? `SINAPI ${avaliacao.fontes.indicesConstrucao.sinapi.referencia}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "nenhum índice gravado"}
              </li>
              <li>
                Pedidos LGPD em banco: {avaliacao.fontes.pedidosLgpd.emAnalise} em análise (de{" "}
                {avaliacao.fontes.pedidosLgpd.totalGravados} gravado(s)) ·{" "}
                {avaliacao.fontes.pedidosLgpd.protocolosEmAnalise.length
                  ? `protocolos: ${avaliacao.fontes.pedidosLgpd.protocolosEmAnalise.map((p) => p.protocolo).join(", ")}`
                  : "nenhum pendente"}
              </li>
            </ul>
          </div>
        )}
        <ListaAlertasEquipe alertas={alertas} />
      </div>
    </section>
  );
}

function ListaAlertasEquipe({ alertas }: { alertas: AlertaRegistrado[] }) {
  if (!alertas.length) {
    return (
      <p className="grupo-ajuda" style={{ marginTop: 10 }}>
        Nenhum alerta operacional disparado até o momento.
      </p>
    );
  }
  return (
    <ul className="plat-linhas" style={{ listStyle: "none", margin: "12px 0 0", padding: 0 }}>
      {alertas.map((a) => {
        const st = ROTULO_ENTREGA[a.statusEntrega];
        return (
          <li
            key={a.id}
            className="plat-linha"
            style={{ flexDirection: "column", alignItems: "flex-start", gap: 6, padding: "10px 12px" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <strong>
                {ROTULO_CATEGORIA[a.categoria]} · {a.titulo}
              </strong>
              <span className={`grupo-status ${st.classe}`}>{st.texto}</span>
            </div>
            <p style={{ margin: 0, fontSize: 13 }}>{a.resumo}</p>
            <small style={{ color: "var(--p-texto3)" }}>
              Destinatários da equipe: {a.destinatarios.length ? a.destinatarios.join(", ") : "nenhum cadastrado"} ·{" "}
              {a.detalheEntrega} · {new Date(a.criadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}
            </small>
          </li>
        );
      })}
    </ul>
  );
}

/** Cartão de últimos alertas operacionais da equipe exibido na tela Hoje. */
export function CartaoUltimosAlertasEquipe() {
  const ambiente = useAmbiente(),
    pode = temPermissao(ambiente, "integracoes.ler");
  const r = useCarregar(
    () => (pode ? api.leiloes.mercado.avisos.ultimosAlertas.query({ site: SITE, limite: 5 }) : Promise.resolve(null)),
    [pode],
  );
  if (!pode || !r.dados) return null;
  const alertas = r.dados.itens;
  return (
    <section
      className="grupo-cartao"
      aria-labelledby="hoje-ultimos-alertas-equipe"
      style={{
        background: "#ffffff",
        border: "1px solid var(--p-borda)",
        borderRadius: 14,
        padding: 18,
      }}
    >
      <div
        className="grupo-topo"
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}
      >
        <div>
          <span className="grupo-eyebrow">Infraestrutura aprovada · Servidor Kytto (WAHA)</span>
          <h2 id="hoje-ultimos-alertas-equipe" style={{ margin: "2px 0 0", fontSize: 17 }}>
            <ShieldCheck aria-hidden="true" className="avisos-ico" /> Últimos alertas operacionais da equipe
          </h2>
        </div>
        <Link className="plat-botao sec peq" to="/plataforma/integracoes#whatsapp-waha">
          Configurar em Integrações
        </Link>
      </div>
      <p className="grupo-ajuda" style={{ margin: "6px 0 10px" }}>
        Validade real do Certificado A1 no cofre fiscal, índices de construção de fonte real (INCC BACEN SGS 189, CUB-MT
        e SINAPI) e pedidos LGPD gravados em banco — enviados somente aos destinatários cadastrados da equipe, sem dados
        pessoais e marcados como entregues apenas após confirmação do WAHA.
      </p>
      <ListaAlertasEquipe alertas={alertas} />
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
