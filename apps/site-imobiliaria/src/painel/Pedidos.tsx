import { MessageCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, lerTokenPainel, mensagemErro, type Pedido, SITE } from "../lib/api";
import { dataCurta, haQuanto, linkWhatsApp, reais, telefone } from "../lib/formato";
import { useCarregar, useSite } from "../lib/marca";
import { useBuscaPrivada } from "../lib/useBuscaPrivada";
import { AgendarVisita } from "./AgendarVisita";
import { filtrarOperacao } from "./gestao/operacao";
import { useRaizGestao } from "./gestao/rotas";
import { NovoPedido } from "./NovoPedido";
import { ProximaAcao } from "./ProximaAcao";
import { ErroPainel } from "./Resumo";
import { SelecoesPedido } from "./SelecoesPedido";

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

type PessoaEquipe = { id: string; nome: string };
export function Pedidos() {
  const [equipe, setEquipe] = useState<PessoaEquipe[]>([]);
  useEffect(() => {
    let vivo = true;
    fetch("/painel/equipe", { headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((p) => {
        if (vivo) setEquipe(p);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  const raiz = useRaizGestao();
  const local = useLocation();
  const voltar = (local.state as { voltar?: unknown } | null)?.voltar;
  const retorno = typeof voltar === "string" && voltar.startsWith(`${raiz}/`) ? voltar : `${raiz}/pedidos`;
  const [params, setParams] = useSearchParams();
  const statusParametro = params.get("status") ?? "";
  const status = Object.hasOwn(SITUACAO, statusParametro) ? (statusParametro as Pedido["status"]) : "";
  const { termo, pesquisar, filtros } = useBuscaPrivada(params, setParams);
  const id = params.get("id");
  const r = useCarregar(
    () => api.imobiliaria.admin.pedidos.listar.query({ site: SITE, status: status ? [status] : undefined }),
    [status],
  );
  if (r.erro) return <ErroPainel mensagem={r.erro} aoTentar={r.recarregar} />;
  const visiveis = filtrarOperacao(r.dados ?? [], filtros).filter((p) => !id || p.id === id);
  return (
    <div className="painel-pagina">
      <h1>{id ? "Detalhes do pedido" : "Pedidos"}</h1>
      {!id && <NovoPedido aoSalvar={r.recarregar} />}
      {id ? (
        <Link to={retorno}>← Voltar para o atendimento</Link>
      ) : (
        <label className="gestao-busca">
          <span className="so-leitor">Buscar pedidos</span>
          <input
            placeholder="Nome, telefone, protocolo ou imóvel"
            value={termo}
            onChange={(e) => pesquisar(e.target.value)}
          />
        </label>
      )}
      {!id && (
        <div className="pilulas">
          {["", ...Object.keys(SITUACAO)].map((s) => (
            <button
              key={s || "todos"}
              type="button"
              aria-pressed={status === s}
              className={status === s ? "ativo" : ""}
              onClick={() => {
                const proximo = new URLSearchParams(params);
                s ? proximo.set("status", s) : proximo.delete("status");
                setParams(proximo);
              }}
            >
              {s ? SITUACAO[s] : "Todos"}
            </button>
          ))}
        </div>
      )}
      {!r.dados ? (
        <span className="girando" aria-busy="true" />
      ) : visiveis.length === 0 ? (
        <div className="vazio">
          <p>
            Nenhum pedido{" "}
            {id
              ? "encontrado com este identificador"
              : termo
                ? "encontrado nesta busca"
                : status
                  ? `com a situação "${SITUACAO[status]}"`
                  : "ainda"}
            . Os pedidos do site, do WhatsApp e dos portais aparecem aqui.
          </p>
        </div>
      ) : (
        <ul className="pedidos">
          {visiveis.map((p) => (
            <CartaoPedido
              equipe={equipe}
              key={p.id}
              pedido={p}
              aoMudar={r.recarregar}
              destaque={params.get("id") === p.id}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function CartaoPedido({
  pedido: p,
  aoMudar,
  destaque,
  equipe,
}: {
  pedido: Pedido;
  aoMudar: () => void;
  destaque: boolean;
  equipe: PessoaEquipe[];
}) {
  const raiz = useRaizGestao();
  const site = useSite();
  const ambiente = useAmbiente();
  const [responsavel, setResponsavel] = useState(p.responsavelId ?? "");
  useEffect(() => setResponsavel(p.responsavelId ?? ""), [p.responsavelId]);
  const [obs, setObs] = useState(p.observacoesInternas ?? "");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState("");
  const emCurso = useRef(false);
  const atualizar = async (mudanca: {
    status?: Pedido["status"];
    observacoesInternas?: string | null;
    responsavelId?: string | null;
  }) => {
    if (emCurso.current) return;
    emCurso.current = true;
    setSalvando(true);
    setAviso("");
    setErro(null);
    try {
      await api.imobiliaria.admin.pedidos.atualizar.mutate({ site: SITE, id: p.id, ...mudanca });
      setAviso("Pedido atualizado.");
      aoMudar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      emCurso.current = false;
      setSalvando(false);
    }
  };
  const whats = linkWhatsApp(
    p.telefone,
    `Olá, ${p.nome.split(" ")[0]}! Aqui é da ${site.marca.nomeCurto}, sobre o seu pedido ${p.protocolo}${p.imovelCodigo ? ` do imóvel ${p.imovelCodigo}` : ""}.`,
  );
  return (
    <li className={`pedido ${p.status === "novo" ? "pedido-novo" : ""} ${destaque ? "pedido-destaque" : ""}`}>
      <div className="pedido-cabeca">
        <span className={`tipo tipo-${p.tipo}`}>{TIPO[p.tipo]}</span>
        <strong>{p.nome}</strong>
        <span className="nota">
          {haQuanto(p.criadoEm)} · {p.protocolo} · via {p.origem}
        </span>
      </div>
      <div className="pedido-corpo">
        <p>
          <a href={`tel:${p.telefone}`}>{telefone(p.telefone)}</a>
          {p.email && (
            <>
              {" "}
              · <a href={`mailto:${p.email}`}>{p.email}</a>
            </>
          )}
        </p>
        {p.imovelCodigo && (
          <p>
            Imóvel <Link to={`${raiz}/imoveis/${p.imovelId}`}>{p.imovelCodigo}</Link>
          </p>
        )}
        {p.visita && (
          <p>
            Quer visitar em <strong>{dataCurta(`${p.visita.data}T12:00:00`)}</strong>, de {PERIODO[p.visita.periodo]}
          </p>
        )}
        {p.proposta && (
          <p>
            Oferece <strong>{reais(p.proposta.valor)}</strong> ({p.proposta.forma.replace("_", " ")})
          </p>
        )}
        {p.anuncio && (
          <p>
            {p.anuncio.finalidade === "venda" ? "Vender" : "Alugar"} {p.anuncio.tipo.replace("_", " ")} no{" "}
            {p.anuncio.bairro}
            {p.anuncio.valorPretendido ? `, pede ${reais(p.anuncio.valorPretendido)}` : ""}
          </p>
        )}
        {p.tipo === "simulacao" && p.encomenda?.precoMax !== undefined && (
          <p>
            Faixa de compra informada na simulação:{" "}
            <strong>
              {reais(p.encomenda.precoMin ?? 0)} a {reais(p.encomenda.precoMax)}
            </strong>
            . A renda exata não foi armazenada neste pedido; crédito sujeito à análise.
          </p>
        )}
        {p.mensagem && <p className="pedido-mensagem">{p.mensagem}</p>}
        {p.consentimentoGrupo && <p className="nota">Aceita ofertas das outras empresas do grupo.</p>}
      </div>
      <div className="pedido-acoes">
        {whats && (
          <a className="botao botao-whats botao-pequeno" href={whats} target="_blank" rel="noreferrer">
            <MessageCircle aria-hidden="true" /> Responder
          </a>
        )}
        <label className="so-leitor" htmlFor={`sit-${p.id}`}>
          Situação
        </label>
        <select
          disabled={salvando}
          id={`sit-${p.id}`}
          value={p.status}
          onChange={(e) => atualizar({ status: e.target.value as Pedido["status"] })}
        >
          {Object.entries(SITUACAO).map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <div className="linha-acao">
        <label htmlFor={`responsavel-${p.id}`}>Responsável pelo atendimento</label>
        <select
          id={`responsavel-${p.id}`}
          value={responsavel}
          disabled={salvando || !!p.visita?.agendamento}
          onChange={(e) => setResponsavel(e.target.value)}
        >
          <option value="">Sem responsável</option>
          {responsavel && !equipe.some((u) => u.id === responsavel) && (
            <option value={responsavel}>Responsável anterior; escolha uma pessoa ativa</option>
          )}
          {equipe.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nome}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="botao botao-contorno botao-pequeno"
          disabled={salvando || !!p.visita?.agendamento || responsavel.trim() === (p.responsavelId ?? "")}
          onClick={() => atualizar({ responsavelId: responsavel.trim() || null })}
        >
          Salvar responsável
        </button>
      </div>
      <div className="linha-acao">
        <label className="so-leitor" htmlFor={`obs-${p.id}`}>
          Anotação da equipe
        </label>
        <input
          id={`obs-${p.id}`}
          placeholder="Anotação da equipe (o cliente não vê)"
          value={obs}
          onChange={(e) => setObs(e.target.value)}
        />
        <button
          type="button"
          className="botao botao-contorno botao-pequeno"
          disabled={salvando || obs === (p.observacoesInternas ?? "")}
          onClick={() => atualizar({ observacoesInternas: obs || null })}
        >
          Salvar
        </button>
      </div>
      {temPermissao(ambiente, "fiscal.rascunho.gravar") && (
        <Link to={`/plataforma/fiscal?pedido=${p.id}&novo=1`}>Preparar documento deste atendimento</Link>
      )}
      {destaque && <SelecoesPedido pedidoId={p.id} />}
      <AgendarVisita pedido={p} aoMudar={aoMudar} />
      <ProximaAcao
        key={`${p.id}-${p.proximaAcao?.id ?? "sem"}-${String(p.proximaAcao?.concluidaEm ?? "pendente")}`}
        pedido={p}
        aoMudar={aoMudar}
      />
      {aviso && (
        <p role="status" className="nota">
          {aviso}
        </p>
      )}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </li>
  );
}
