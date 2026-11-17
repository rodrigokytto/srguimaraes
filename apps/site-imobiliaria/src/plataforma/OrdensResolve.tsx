/**
 * Ordens de serviço da loja Resolve (equipe): pedidos do site com agenda, técnico, valor, status e cobrança.
 * O cliente acompanha pelo site com o protocolo; o que a equipe registra aqui é o que ele vê.
 */
import { Wrench } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useCarregar } from "../lib/marca";
import { type OrdemEquipe, ordensEquipe, reaisDeCentavos } from "../lib/resolveOrdens";
import { Carregando, Erro } from "./comum";
import { dataHora, useAcao, Vazio } from "./credito-comum";
import "./grupo.css";
import "./analise-credito.css";

const STATUS: Record<string, string> = {
  recebida: "Recebida",
  agendada: "Agendada",
  a_caminho: "A caminho",
  em_execucao: "Em execução",
  concluida: "Concluída",
  cancelada: "Cancelada",
};
const PROXIMO: Record<string, string[]> = {
  recebida: ["cancelada"],
  agendada: ["a_caminho", "cancelada"],
  a_caminho: ["em_execucao", "cancelada"],
  em_execucao: ["concluida"],
  concluida: [],
  cancelada: [],
};
const PERIODO: Record<string, string> = {
  manha: "manhã",
  tarde: "tarde",
  noite: "noite",
  qualquer: "qualquer horário",
};

function Agendar({ o, aoSalvar }: { o: OrdemEquipe; aoSalvar: () => void }) {
  const acao = useAcao();
  const [dataAg, setData] = useState(o.agenda?.data ?? o.preferencia.data);
  const [faixa, setFaixa] = useState(o.agenda?.faixa ?? "08:00-10:00");
  const [tecnico, setTecnico] = useState(o.tecnico?.nome ?? "");
  const [veiculo, setVeiculo] = useState(o.tecnico?.veiculo ?? "");
  const [valor, setValor] = useState(
    o.valorCentavos !== null
      ? (o.valorCentavos / 100).toFixed(2)
      : o.servico.valorTabelaCentavos !== null
        ? (o.servico.valorTabelaCentavos / 100).toFixed(2)
        : "",
  );
  const [nota, setNota] = useState("");
  const salvar = (e: FormEvent) => {
    e.preventDefault();
    void acao
      .executar(
        () =>
          ordensEquipe.agendar(o.protocolo, {
            data: dataAg,
            faixa,
            tecnicoNome: tecnico,
            veiculo: veiculo || undefined,
            valorCentavos: Math.round(Number(valor.replace(",", ".")) * 100),
            notaPublica: nota || undefined,
          }),
        "Agendamento registrado. O cliente já vê no rastreamento.",
      )
      .then((ok) => ok && aoSalvar());
  };
  return (
    <form className="grupo-form" onSubmit={salvar} aria-label={`Agendar ${o.protocolo}`}>
      {acao.avisos}
      <label>
        Data
        <input type="date" value={dataAg} onChange={(e) => setData(e.target.value)} required />
      </label>
      <label>
        Faixa (ex.: 08:00-10:00)
        <input value={faixa} onChange={(e) => setFaixa(e.target.value)} pattern="\d{2}:\d{2}-\d{2}:\d{2}" required />
      </label>
      <label>
        Técnico
        <input value={tecnico} onChange={(e) => setTecnico(e.target.value)} required minLength={2} />
      </label>
      <label>
        Veículo (opcional)
        <input value={veiculo} onChange={(e) => setVeiculo(e.target.value)} />
      </label>
      <label>
        Valor (R$)
        <input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} required />
      </label>
      <label>
        Recado ao cliente (opcional)
        <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} />
      </label>
      <button className="plat-botao peq" type="submit" disabled={acao.ocupado}>
        {o.agenda ? "Reagendar" : "Agendar"}
      </button>
    </form>
  );
}

function Cobranca({ o, aoSalvar }: { o: OrdemEquipe; aoSalvar: () => void }) {
  const acao = useAcao();
  const [url, setUrl] = useState("");
  const [forma, setForma] = useState("Pix, boleto ou cartão");
  return (
    <form
      className="grupo-form"
      aria-label={`Cobrança ${o.protocolo}`}
      onSubmit={(e) => {
        e.preventDefault();
        void acao
          .executar(
            () => ordensEquipe.cobranca(o.protocolo, { url, forma }),
            "Link de pagamento disponível ao cliente.",
          )
          .then((ok) => ok && aoSalvar());
      }}
    >
      {acao.avisos}
      <p className="grupo-ajuda">
        Emita a cobrança no provedor contratado (ex.: fatura Asaas com Pix, boleto e cartão) e cole o link. O site não
        recebe dados de cartão.
      </p>
      <label>
        Link de pagamento (https)
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} required />
      </label>
      <label>
        Formas aceitas
        <input value={forma} onChange={(e) => setForma(e.target.value)} maxLength={40} />
      </label>
      <button className="plat-botao sec peq" type="submit" disabled={acao.ocupado}>
        Registrar link de pagamento
      </button>
    </form>
  );
}

function Ordem({ o, aoMudar }: { o: OrdemEquipe; aoMudar: () => void }) {
  const acao = useAcao();
  const whatsapp = `https://wa.me/${o.cliente.telefone}?text=${encodeURIComponent(
    `Olá, ${o.cliente.nome.split(" ")[0]}! Aqui é a Resolve sobre a ordem ${o.protocolo}.`,
  )}`;
  return (
    <details className="grupo-cartao">
      <summary>
        <strong>{o.protocolo}</strong> · {o.servico.descricao} · {o.cliente.bairro} ·{" "}
        <span
          className={`cred-selo ${o.status === "concluida" ? "ok" : o.status === "cancelada" ? "ruim" : "atencao"}`}
        >
          {STATUS[o.status]}
        </span>
      </summary>
      {acao.avisos}
      <dl className="cred-indicadores">
        <div>
          <dt>Cliente</dt>
          <dd>{o.cliente.nome}</dd>
        </div>
        <div>
          <dt>Preferência</dt>
          <dd>
            {o.preferencia.data} · {PERIODO[o.preferencia.periodo] ?? o.preferencia.periodo}
          </dd>
        </div>
        <div>
          <dt>Agenda</dt>
          <dd>{o.agenda ? `${o.agenda.data} · ${o.agenda.faixa}` : "—"}</dd>
        </div>
        <div>
          <dt>Valor</dt>
          <dd>
            {o.valorCentavos !== null
              ? reaisDeCentavos(o.valorCentavos)
              : o.servico.valorTabelaCentavos !== null
                ? `tabela ${reaisDeCentavos(o.servico.valorTabelaCentavos)}`
                : "—"}
          </dd>
        </div>
      </dl>
      {o.observacao && <p className="grupo-ajuda">Relato do cliente: {o.observacao}</p>}
      <div className="grupo-acoes">
        <a className="plat-botao sec peq" href={whatsapp} target="_blank" rel="noopener noreferrer">
          WhatsApp do cliente
        </a>
        {PROXIMO[o.status]?.map((p) => (
          <button
            key={p}
            type="button"
            className={`plat-botao peq ${p === "cancelada" ? "sec" : ""}`}
            disabled={acao.ocupado}
            onClick={() =>
              void acao
                .executar(() => ordensEquipe.avancar(o.protocolo, { para: p }), `Ordem: ${STATUS[p]}.`)
                .then((ok) => ok && aoMudar())
            }
          >
            {p === "cancelada" ? "Cancelar" : `Marcar: ${STATUS[p]}`}
          </button>
        ))}
        {o.cobranca && !o.cobranca.paga && (
          <button
            type="button"
            className="plat-botao sec peq"
            disabled={acao.ocupado}
            onClick={() =>
              void acao
                .executar(() => ordensEquipe.paga(o.protocolo), "Pagamento confirmado.")
                .then((ok) => ok && aoMudar())
            }
          >
            Confirmar pagamento recebido
          </button>
        )}
      </div>
      {(o.status === "recebida" || o.status === "agendada") && <Agendar o={o} aoSalvar={aoMudar} />}
      {o.valorCentavos !== null && !o.cobranca && o.status !== "cancelada" && <Cobranca o={o} aoSalvar={aoMudar} />}
      {o.cobranca && (
        <p className="grupo-ajuda">
          Cobrança:{" "}
          <a href={o.cobranca.url} target="_blank" rel="noopener noreferrer">
            abrir a fatura no provedor
          </a>{" "}
          · {o.cobranca.forma} · {o.cobranca.paga ? "paga" : "aberta"}
        </p>
      )}
      <ul className="cred-lista-simples">
        {o.historico.map((h) => (
          <li key={`${h.em}-${h.status}`}>
            {dataHora(h.em)} · {STATUS[h.status]} · {h.por}
            {h.notaPublica ? ` · ao cliente: ${h.notaPublica}` : ""}
            {h.notaInterna ? ` · interna: ${h.notaInterna}` : ""}
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function OrdensResolve() {
  const [filtro, setFiltro] = useState("");
  const lista = useCarregar(async () => ordensEquipe.listar(filtro || undefined), [filtro]);
  return (
    <div className="grupo-pagina">
      <header className="grupo-cabecalho">
        <h1>
          <Wrench aria-hidden size={22} /> Ordens de serviço Resolve
        </h1>
        <p className="grupo-ajuda">
          Pedidos feitos na loja Resolve. Agende com data, técnico e valor; o cliente acompanha pelo protocolo no site.
        </p>
      </header>
      <label>
        Situação
        <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="">Todas</option>
          {Object.entries(STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {lista.erro ? (
        <Erro mensagem={lista.erro} tentar={lista.recarregar} />
      ) : !lista.dados ? (
        <Carregando />
      ) : lista.dados.length === 0 ? (
        <Vazio>Nenhuma ordem nesta situação.</Vazio>
      ) : (
        lista.dados.map((o) => <Ordem key={o.protocolo} o={o} aoMudar={lista.recarregar} />)
      )}
    </div>
  );
}
