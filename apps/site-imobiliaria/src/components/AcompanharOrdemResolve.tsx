/**
 * Rastreamento real da ordem de serviço Resolve: protocolo + 4 últimos dígitos do telefone. Mostra só o que a
 * equipe registrou (status, agenda, técnico, valor, link de pagamento) e a linha do tempo.
 */
import { CalendarCheck, CheckCircle2, CreditCard, MessageCircle, Search } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import "./acompanhar-ordem-resolve.css";
import { acompanharOrdemResolve, linkGoogleAgenda, type OrdemPublica, reaisDeCentavos } from "../lib/resolveOrdens";

const ETAPAS: OrdemPublica["status"][] = ["recebida", "agendada", "a_caminho", "em_execucao", "concluida"];
const ROTULO_ETAPA: Record<string, string> = {
  recebida: "Recebida",
  agendada: "Agendada",
  a_caminho: "A caminho",
  em_execucao: "Em execução",
  concluida: "Concluída",
};
const data = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR");

export default function AcompanharOrdemResolve({ protocoloInicial = "" }: { protocoloInicial?: string }) {
  const [protocolo, setProtocolo] = useState(protocoloInicial);
  const [final, setFinal] = useState("");
  const [ordem, setOrdem] = useState<OrdemPublica | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    if (protocoloInicial) setProtocolo(protocoloInicial);
  }, [protocoloInicial]);
  const consultar = async (e: FormEvent) => {
    e.preventDefault();
    setErro(null);
    setOcupado(true);
    try {
      setOrdem(await acompanharOrdemResolve(protocolo.trim().toUpperCase(), final));
    } catch (falha) {
      setOrdem(null);
      setErro((falha as Error).message);
    } finally {
      setOcupado(false);
    }
  };
  const indice = ordem ? ETAPAS.indexOf(ordem.status) : -1;
  return (
    <div className="resolve-rastreio">
      <form onSubmit={consultar} className="resolve-rastreio-form" aria-label="Rastrear ordem de serviço">
        <label>
          Protocolo
          <input
            value={protocolo}
            onChange={(e) => setProtocolo(e.target.value)}
            placeholder="RES-2026-000000"
            autoComplete="off"
            required
          />
        </label>
        <label>
          4 últimos dígitos do seu telefone
          <input
            value={final}
            onChange={(e) => setFinal(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            autoComplete="off"
            required
          />
        </label>
        <button type="submit" disabled={ocupado || final.length !== 4 || !protocolo}>
          <Search size={16} aria-hidden /> Rastrear minha ordem de serviço
        </button>
      </form>
      {erro && (
        <p role="alert" className="resolve-rastreio-erro">
          {erro}
        </p>
      )}
      {ordem && (
        <section aria-label={`Ordem ${ordem.protocolo}`} className="resolve-rastreio-ordem">
          <h3>
            {ordem.servico} · {ordem.bairro}
          </h3>
          <p>
            <strong>{ordem.statusRotulo}</strong>
          </p>
          {ordem.status !== "cancelada" && (
            <ol className="resolve-etapas">
              {ETAPAS.map((s, i) => (
                <li key={s} className={i <= indice ? "feita" : ""} aria-current={i === indice ? "step" : undefined}>
                  {i <= indice && <CheckCircle2 size={14} aria-hidden />} {ROTULO_ETAPA[s]}
                </li>
              ))}
            </ol>
          )}
          <dl className="resolve-rastreio-dados">
            <div>
              <dt>Data e horário</dt>
              <dd>
                {ordem.agenda
                  ? `${data(ordem.agenda.data)} · ${ordem.agenda.faixa.replace("-", " às ")}`
                  : `Preferência: ${data(ordem.preferencia.data)} (a confirmar pela equipe)`}
              </dd>
            </div>
            <div>
              <dt>Técnico</dt>
              <dd>
                {ordem.tecnico
                  ? `${ordem.tecnico.nome}${ordem.tecnico.veiculo ? ` · ${ordem.tecnico.veiculo}` : ""}`
                  : "Definido pela equipe no agendamento"}
              </dd>
            </div>
            <div>
              <dt>Valor</dt>
              <dd>
                {ordem.valorCentavos !== null
                  ? reaisDeCentavos(ordem.valorCentavos)
                  : ordem.valorTabelaCentavos !== null
                    ? `${reaisDeCentavos(ordem.valorTabelaCentavos)} (tabela; a equipe confirma)`
                    : "A equipe confirma"}
              </dd>
            </div>
          </dl>
          <div className="resolve-rastreio-acoes">
            {ordem.pagamento && !ordem.pagamento.paga && (
              <a href={ordem.pagamento.url} target="_blank" rel="noopener noreferrer" className="resolve-botao pagar">
                <CreditCard size={16} aria-hidden /> Pagar online agora ({ordem.pagamento.forma})
              </a>
            )}
            {ordem.pagamento?.paga && <span className="resolve-pago">Pagamento confirmado</span>}
            {ordem.status !== "cancelada" && ordem.status !== "concluida" && (
              <a
                href={linkGoogleAgenda({
                  protocolo: ordem.protocolo,
                  servico: ordem.servico,
                  bairro: ordem.bairro,
                  data: ordem.agenda?.data ?? ordem.preferencia.data,
                  faixa: ordem.agenda?.faixa ?? null,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="resolve-botao"
              >
                <CalendarCheck size={16} aria-hidden /> Adicionar ao Google Agenda
              </a>
            )}
            <a
              href={`https://wa.me/5565999883320?text=${encodeURIComponent(`Olá! Quero falar sobre minha ordem de serviço ${ordem.protocolo}.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="resolve-botao whatsapp"
            >
              <MessageCircle size={16} aria-hidden /> Falar com a Central no WhatsApp
            </a>
          </div>
          <h4>Linha do tempo</h4>
          <ul className="resolve-linha-tempo">
            {ordem.linhaDoTempo.map((h) => (
              <li key={`${h.em}-${h.status}`}>
                {new Date(h.em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} · {h.rotulo}
                {h.nota ? ` · ${h.nota}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
