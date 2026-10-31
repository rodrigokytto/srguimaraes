import { CheckCircle2, MessageCircle } from "lucide-react";
import { type ReactNode, useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { api, type Entradas, mensagemErro, SITE } from "../lib/api";
import { linkWhatsApp } from "../lib/formato";
import { useSite } from "../lib/marca";

type EntradaPedido = Entradas["publico"]["enviarPedido"];
type Tipo = EntradaPedido["tipo"];

const ROTULO_ENVIO: Record<Tipo, string> = {
  visita: "Pedir visita",
  proposta: "Enviar proposta",
  interesse: "Quero saber mais",
  encomenda: "Encomendar imóvel",
  anunciar: "Pedir avaliação",
  contato: "Enviar mensagem",
  simulacao: "Falar com um especialista",
};

const CONFIRMACAO: Record<Tipo, string> = {
  visita: "Pedido de visita recebido. Vamos confirmar o horário com você.",
  proposta: "Proposta recebida. Vamos levar ao proprietário e responder com o retorno.",
  interesse: "Recebemos seu interesse. Um corretor vai falar com você.",
  encomenda: "Encomenda registrada. Avisamos assim que entrar um imóvel com esse perfil.",
  anunciar: "Recebemos seu imóvel. Vamos marcar a avaliação gratuita.",
  contato: "Mensagem recebida. Respondemos em horário comercial.",
  simulacao: "Recebemos sua simulação. Um especialista em crédito vai falar com você.",
};

function utmDaUrl(): Record<string, string> | undefined {
  const p = new URLSearchParams(window.location.search);
  const utm: Record<string, string> = {};
  for (const [k, v] of p) if (k.startsWith("utm_")) utm[k] = v.slice(0, 120);
  return Object.keys(utm).length ? utm : undefined;
}

export interface FormularioPedidoProps {
  tipo: Tipo;
  imovel?: string;
  imovelCodigo?: string;
  /** Campos específicos do tipo de pedido (dia da visita, valor da proposta...). */
  children?: ReactNode;
  /** Monta a parte específica do pedido; devolve texto para mostrar erro de preenchimento. */
  extra?: () => Partial<EntradaPedido> | string;
  mensagemPadrao?: string;
  pedirMensagem?: boolean;
  rotuloEnvio?: string;
}

export function FormularioPedido({
  tipo,
  imovel,
  imovelCodigo,
  children,
  extra,
  mensagemPadrao = "",
  pedirMensagem = true,
  rotuloEnvio,
}: FormularioPedidoProps) {
  const site = useSite();
  const prefixo = useId();
  const [nome, setNome] = useState("");
  const [tel, setTel] = useState("");
  const [email, setEmail] = useState("");
  const [mensagem, setMensagem] = useState(mensagemPadrao);
  const [aceite, setAceite] = useState(false);
  const [grupo, setGrupo] = useState(false);
  const [armadilha, setArmadilha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [protocolo, setProtocolo] = useState<string | null>(null);

  useEffect(() => {
    if (erro) document.getElementById(`${prefixo}-erro`)?.focus();
  }, [erro, prefixo]);

  const enviar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    if (!e.currentTarget.reportValidity()) return;
    if (!aceite) return setErro("Marque a autorização de contato para enviar.");
    const partes = extra?.();
    if (typeof partes === "string") return setErro(partes);
    setEnviando(true);
    try {
      const r = await api.imobiliaria.publico.enviarPedido.mutate({
        site: SITE,
        tipo,
        imovel,
        nome,
        telefone: tel,
        email: email || undefined,
        mensagem: mensagem || undefined,
        consentimentoContato: true,
        consentimentoGrupo: grupo,
        utm: utmDaUrl(),
        website: armadilha || undefined,
        ...partes,
      });
      setProtocolo(r.protocolo);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setEnviando(false);
    }
  };

  if (protocolo) {
    const numero =
      tipo === "visita" || tipo === "proposta" || tipo === "interesse"
        ? site.contatos.whatsappVendas
        : site.contatos.whatsappPlantao;
    const whats = linkWhatsApp(
      numero,
      `Olá! Acabei de enviar o pedido ${protocolo}${imovelCodigo ? ` sobre o imóvel ${imovelCodigo}` : ""} pelo site.`,
    );
    return (
      <div className="pedido-ok" role="status">
        <CheckCircle2 aria-hidden="true" />
        <p className="pedido-ok-titulo">{CONFIRMACAO[tipo]}</p>
        <p>
          Protocolo <strong>{protocolo}</strong>
        </p>
        {whats && (
          <a className="botao botao-whats" href={whats} target="_blank" rel="noreferrer">
            <MessageCircle aria-hidden="true" /> Adiantar pelo WhatsApp
          </a>
        )}
      </div>
    );
  }

  return (
    <form className="formulario" method="post" onSubmit={enviar} noValidate>
      {children}
      <div className="campo">
        <label htmlFor={`${prefixo}-nome-${tipo}`}>Seu nome</label>
        <input
          id={`${prefixo}-nome-${tipo}`}
          name="nome"
          minLength={2}
          maxLength={160}
          required
          autoComplete="name"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
      </div>
      <div className="campos-dupla">
        <div className="campo">
          <label htmlFor={`${prefixo}-tel-${tipo}`}>WhatsApp com DDD</label>
          <input
            id={`${prefixo}-tel-${tipo}`}
            name="telefone"
            maxLength={30}
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(65) 99999-0000"
            value={tel}
            onChange={(e) => setTel(e.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor={`${prefixo}-email-${tipo}`}>E-mail (opcional)</label>
          <input
            id={`${prefixo}-email-${tipo}`}
            name="email"
            maxLength={160}
            spellCheck={false}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>
      {pedirMensagem && (
        <div className="campo">
          <label htmlFor={`${prefixo}-msg-${tipo}`}>Mensagem (opcional)</label>
          <textarea
            id={`${prefixo}-msg-${tipo}`}
            name="mensagem"
            maxLength={3000}
            rows={3}
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
          />
        </div>
      )}
      <div className="armadilha" hidden aria-hidden="true">
        <label>
          Site
          <input tabIndex={-1} autoComplete="off" value={armadilha} onChange={(e) => setArmadilha(e.target.value)} />
        </label>
      </div>
      <label className="marcar">
        <input type="checkbox" required checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
        <span>
          Autorizo a {site.marca.nomeCurto} a falar comigo por WhatsApp, telefone ou e-mail sobre este pedido.{" "}
          <Link to="/privacidade">Como usamos seus dados</Link>
        </span>
      </label>
      <label className="marcar">
        <input type="checkbox" checked={grupo} onChange={(e) => setGrupo(e.target.checked)} />
        <span>Quero receber também ofertas das outras empresas do grupo (opcional).</span>
      </label>
      {erro && (
        <p id={`${prefixo}-erro`} tabIndex={-1} className="erro" role="alert">
          {erro}
        </p>
      )}
      <button className="botao botao-largo" type="submit" disabled={enviando}>
        {enviando ? "Enviando…" : (rotuloEnvio ?? ROTULO_ENVIO[tipo])}
      </button>
    </form>
  );
}
