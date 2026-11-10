import { Calendar, CheckSquare, List } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { diaComercial } from "../lib/central-corretor";
import { useCarregar } from "../lib/marca";
import { PERIODOS, visitaAtiva } from "../painel/gestao/operacao";
import AgendaGoogleGrupo from "./AgendaGoogleGrupo";
import { Carregando, Erro } from "./comum";

const dataCurta = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", day: "numeric", month: "short" });
const dataLonga = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const diaDaSemana = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "short" });
const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", hour: "2-digit", minute: "2-digit" });
const dataCivil = (dia: string) => new Date(`${dia}T12:00:00Z`);
const chaveCivil = (data: Date) => data.toISOString().slice(0, 10);

export function diaValido(dia: string | null) {
  if (!dia || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) return "";
  const data = dataCivil(dia);
  return data.getUTCFullYear() >= 1900 && data.getUTCFullYear() <= 9998 && chaveCivil(data) === dia ? dia : "";
}

function somarDias(dia: string, quantidade: number) {
  const data = dataCivil(dia);
  data.setUTCDate(data.getUTCDate() + quantidade);
  return chaveCivil(data);
}

export default function AgendaCampo({
  dia,
  escolherDia,
  online,
}: {
  dia: string;
  escolherDia: (dia: string) => void;
  online: boolean;
}) {
  const [visao, setVisao] = useState<"google" | "compacta">("google");
  const { pathname, search } = useLocation();
  const visitas = useCarregar(
    () =>
      api.imobiliaria.admin.pedidos.listar.query({
        site: SITE,
        status: ["novo", "em_atendimento", "visita_agendada", "proposta"],
      }),
    [],
  );
  useEffect(() => {
    window.addEventListener("online", visitas.recarregar);
    return () => window.removeEventListener("online", visitas.recarregar);
  }, [visitas.recarregar]);
  const hoje = diaComercial(new Date());
  const ancora = dia || hoje;
  const segunda = somarDias(ancora, -((dataCivil(ancora).getUTCDay() + 6) % 7));
  const semana = Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
  const ativos = (visitas.dados ?? [])
    .filter(visitaAtiva)
    .flatMap((p) => {
      const v = p.visita;
      if (!v) return [];
      const data = diaValido(v.agendamento ? diaComercial(v.agendamento.inicio) : v.data);
      return data ? [{ p, v, data }] : [];
    })
    .sort(
      (a, b) =>
        a.data.localeCompare(b.data) || (a.v.agendamento?.inicio ?? "").localeCompare(b.v.agendamento?.inicio ?? ""),
    );
  const exibidos = ativos.filter((v) => (dia ? v.data === dia : v.data >= hoje));

  return (
    <>
      {/* Seletor de visualização superior */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "0.75rem",
          flexWrap: "wrap",
          gap: "0.5rem",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            background: "#f1f5f9",
            padding: "0.2rem",
            borderRadius: "8px",
            border: "1px solid #cbd5e1",
          }}
        >
          <button
            type="button"
            style={{
              padding: "0.4rem 0.75rem",
              border: "none",
              borderRadius: "6px",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer",
              background: visao === "google" ? "#0080A9" : "transparent",
              color: visao === "google" ? "#ffffff" : "#475569",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
            onClick={() => setVisao("google")}
          >
            <Calendar size={15} /> Google Agenda Interativa (Dia/Mês/Equipe)
          </button>
          <button
            type="button"
            style={{
              padding: "0.4rem 0.75rem",
              border: "none",
              borderRadius: "6px",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer",
              background: visao === "compacta" ? "#0080A9" : "transparent",
              color: visao === "compacta" ? "#ffffff" : "#475569",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
            onClick={() => setVisao("compacta")}
          >
            <List size={15} /> Lista Resumida de Campo
          </button>
        </div>

        <Link
          to="/plataforma/aprovacoes"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.35rem",
            fontSize: "0.85rem",
            fontWeight: 600,
            color: "#15803d",
            background: "#dcfce7",
            padding: "0.4rem 0.75rem",
            borderRadius: "6px",
            textDecoration: "none",
          }}
        >
          <CheckSquare size={15} /> Abrir Central de Aprovações
        </Link>
      </div>

      {visao === "google" ? (
        <AgendaGoogleGrupo diaInicial={dia} onEscolherDia={escolherDia} />
      ) : (
        <>
          <section className="campo-agenda" aria-label="Navegação por data">
            <p>Horário de Tangará da Serra. Escolha um dia para filtrar visitas e próximas ações.</p>
            <div className="campo-agenda-controles">
              <button type="button" onClick={() => escolherDia(somarDias(ancora, -7))}>
                Semana anterior
              </button>
              <strong aria-live="polite">
                {dataCurta.format(dataCivil(segunda))} a {dataCurta.format(dataCivil(semana[6]!))}
              </strong>
              <button type="button" onClick={() => escolherDia(somarDias(ancora, 7))}>
                Semana seguinte
              </button>
            </div>
            <div className="campo-agenda-dias">
              {semana.map((data) => (
                <button
                  key={data}
                  type="button"
                  aria-label={dataLonga.format(dataCivil(data))}
                  aria-pressed={dia === data}
                  aria-current={data === hoje ? "date" : undefined}
                  onClick={() => escolherDia(data)}
                >
                  <span>{diaDaSemana.format(dataCivil(data))}</span>
                  <strong>{dataCivil(data).getUTCDate()}</strong>
                </button>
              ))}
            </div>
            <div className="campo-agenda-controles">
              <button type="button" aria-pressed={dia === hoje} onClick={() => escolherDia(hoje)}>
                Hoje
              </button>
              <button type="button" aria-pressed={!dia} onClick={() => escolherDia("")}>
                Próximas datas
              </button>
            </div>
            <label>
              Dia da ação (Cuiabá)
              <input name="dia" type="date" value={dia} onChange={(e) => escolherDia(e.target.value)} />
            </label>
          </section>
          <section className="campo-agenda-visitas" aria-labelledby="campo-agenda-visitas">
            <div className="campo-agenda-topo">
              <h3 id="campo-agenda-visitas">Visitas da Casa Nova</h3>
              <div className="campo-agenda-controles">
                <button type="button" disabled={!online || visitas.carregando} onClick={visitas.recarregar}>
                  Atualizar visitas
                </button>
                <Link to="/plataforma/agenda">Gerenciar visitas</Link>
              </div>
            </div>
            {visitas.erro ? (
              <Erro mensagem={visitas.erro} tentar={online ? visitas.recarregar : undefined} />
            ) : !visitas.dados ? (
              <Carregando texto="Consultando visitas…" />
            ) : exibidos.length ? (
              <>
                <ul className="campo-fila">
                  {exibidos.slice(0, 20).map(({ p, v, data }) => (
                    <li key={p.id}>
                      <strong>
                        {dataCurta.format(dataCivil(data))} ·{" "}
                        {v.agendamento
                          ? `${hora.format(new Date(v.agendamento.inicio))}–${hora.format(new Date(v.agendamento.fim))}`
                          : PERIODOS[v.periodo]}
                      </strong>
                      <p>{v.agendamento ? "Horário reservado pela equipe" : "Solicitada · sem horário reservado"}</p>
                      <Link to={`/plataforma/pedidos?id=${p.id}`} state={{ voltar: pathname + search }}>
                        {p.nome}
                      </Link>
                      <p>
                        {p.imovelCodigo || "Imóvel a definir"} · {p.protocolo}
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p>Nenhuma visita futura registrada.</p>
            )}
          </section>
        </>
      )}
    </>
  );
}
