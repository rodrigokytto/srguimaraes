import { MessageCircle } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, mensagemErro, SITE, type Pedido } from "../lib/api";
import { dataCurta, haQuanto, linkWhatsApp, reais, telefone } from "../lib/formato";
import { useCarregar, useSite } from "../lib/marca";
import { ErroPainel } from "./Resumo";

const TIPO: Record<string, string> = {
  visita: "Visita",
  proposta: "Proposta",
  interesse: "Dúvida",
  encomenda: "Encomenda",
  anunciar: "Quer anunciar",
  contato: "Contato",
  simulacao: "Financiamento",
};
const SITUACAO: Record<string, string> = {
  novo: "Novo",
  em_atendimento: "Em atendimento",
  visita_agendada: "Visita agendada",
  proposta: "Em proposta",
  ganho: "Negócio fechado",
  perdido: "Encerrado",
};
const PERIODO: Record<string, string> = { manha: "manhã", tarde: "tarde", noite: "fim de tarde" };

export function Pedidos() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "";
  const r = useCarregar(() => api.imobiliaria.admin.pedidos.listar.query({ site: SITE, status: status ? [status as never] : undefined }), [status]);
  if (r.erro) return <ErroPainel mensagem={r.erro} />;
  return (
    <div className="painel-pagina">
      <h1>Pedidos</h1>
      <div className="pilulas">
        {["", ...Object.keys(SITUACAO)].map((s) => (
          <button key={s || "todos"} type="button" className={status === s ? "ativo" : ""} onClick={() => setParams(s ? { status: s } : {})}>
            {s ? SITUACAO[s] : "Todos"}
          </button>
        ))}
      </div>
      {!r.dados ? (
        <span className="girando" aria-busy="true" />
      ) : r.dados.length === 0 ? (
        <div className="vazio"><p>Nenhum pedido {status ? `com a situação "${SITUACAO[status]}"` : "ainda"}. Os pedidos do site, do WhatsApp e dos portais aparecem aqui.</p></div>
      ) : (
        <ul className="pedidos">
          {r.dados.map((p) => <CartaoPedido key={p.id} pedido={p} aoMudar={r.recarregar} destaque={params.get("id") === p.id} />)}
        </ul>
      )}
    </div>
  );
}

function CartaoPedido({ pedido: p, aoMudar, destaque }: { pedido: Pedido; aoMudar: () => void; destaque: boolean }) {
  const site = useSite();
  const [obs, setObs] = useState(p.observacoesInternas ?? "");
  const [erro, setErro] = useState<string | null>(null);
  const atualizar = async (mudanca: { status?: Pedido["status"]; observacoesInternas?: string | null }) => {
    setErro(null);
    try {
      await api.imobiliaria.admin.pedidos.atualizar.mutate({ site: SITE, id: p.id, ...mudanca });
      aoMudar();
    } catch (e) {
      setErro(mensagemErro(e));
    }
  };
  const whats = linkWhatsApp(p.telefone, `Olá, ${p.nome.split(" ")[0]}! Aqui é da ${site.marca.nomeCurto}, sobre o seu pedido ${p.protocolo}${p.imovelCodigo ? ` do imóvel ${p.imovelCodigo}` : ""}.`);
  return (
    <li className={`pedido ${p.status === "novo" ? "pedido-novo" : ""} ${destaque ? "pedido-destaque" : ""}`}>
      <div className="pedido-cabeca">
        <span className={`tipo tipo-${p.tipo}`}>{TIPO[p.tipo]}</span>
        <strong>{p.nome}</strong>
        <span className="nota">{haQuanto(p.criadoEm)} · {p.protocolo} · via {p.origem}</span>
      </div>
      <div className="pedido-corpo">
        <p>
          <a href={`tel:${p.telefone}`}>{telefone(p.telefone)}</a>
          {p.email && <> · <a href={`mailto:${p.email}`}>{p.email}</a></>}
        </p>
        {p.imovelCodigo && <p>Imóvel <Link to={`/painel/imoveis/${p.imovelId}`}>{p.imovelCodigo}</Link></p>}
        {p.visita && <p>Quer visitar em <strong>{dataCurta(`${p.visita.data}T12:00:00`)}</strong>, de {PERIODO[p.visita.periodo]}</p>}
        {p.proposta && <p>Oferece <strong>{reais(p.proposta.valor)}</strong> ({p.proposta.forma.replace("_", " ")})</p>}
        {p.anuncio && <p>{p.anuncio.finalidade === "venda" ? "Vender" : "Alugar"} {p.anuncio.tipo.replace("_", " ")} no {p.anuncio.bairro}{p.anuncio.valorPretendido ? `, pede ${reais(p.anuncio.valorPretendido)}` : ""}</p>}
        {p.mensagem && <p className="pedido-mensagem">{p.mensagem}</p>}
        {p.consentimentoGrupo && <p className="nota">Aceita ofertas das outras empresas do grupo.</p>}
      </div>
      <div className="pedido-acoes">
        {whats && <a className="botao botao-whats botao-pequeno" href={whats} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> Responder</a>}
        <label className="so-leitor" htmlFor={`sit-${p.id}`}>Situação</label>
        <select id={`sit-${p.id}`} value={p.status} onChange={(e) => atualizar({ status: e.target.value as Pedido["status"] })}>
          {Object.entries(SITUACAO).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </div>
      <div className="linha-acao">
        <label className="so-leitor" htmlFor={`obs-${p.id}`}>Anotação da equipe</label>
        <input id={`obs-${p.id}`} placeholder="Anotação da equipe (o cliente não vê)" value={obs} onChange={(e) => setObs(e.target.value)} />
        <button type="button" className="botao botao-contorno botao-pequeno" disabled={obs === (p.observacoesInternas ?? "")} onClick={() => atualizar({ observacoesInternas: obs || null })}>Salvar</button>
      </div>
      {erro && <p className="erro">{erro}</p>}
    </li>
  );
}
