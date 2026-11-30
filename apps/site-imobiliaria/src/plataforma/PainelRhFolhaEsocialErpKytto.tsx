import { useCallback, useEffect, useState } from "react";
import { chamar, dataBr, moeda } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Folha e eSocial do ERP sobre o que está gravado no servidor (por empresa da sessão):
 * competências calculadas e fechadas (/api/admin/erp/folha), prévia dos eventos validada nos XSD oficiais e os
 * lotes transmitidos (/api/admin/erp/esocial) com o estado real: validado, assinado, enviado, aceito e recibo.
 * Nenhum colaborador, valor, protocolo ou recibo existe só na tela.
 */

interface PainelRhFolhaEsocialErpKyttoProps {
  /** Mantido por compatibilidade: a empresa vem da sessão de quem está no painel. */
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface CompetenciaFolha {
  competencia: string;
  status: "calculada" | "fechada";
  colaboradores: number;
  dataPagamento: string;
  totais: { brutoCentavos: number; inssCentavos: number; irrfCentavos: number; liquidoCentavos: number };
}

interface OcorrenciaEsocial {
  codigo: string | null;
  descricao: string;
}

export interface EnvioEsocialTela {
  id: string;
  competencia: string;
  etapa: "remuneracao" | "fechamento";
  ambiente: "restrita" | "producao";
  estado: "assinado" | "falha_envio" | "recusado" | "enviado" | "processado" | "processado_com_erros";
  protocolo: string | null;
  validadoXsdEm: string;
  enviadoEm: string | null;
  consultadoEm: string | null;
  certificado: { titular: string; validoAte: string };
  retornoEnvio: { cdResposta: number; descResposta: string; ocorrencias: OcorrenciaEsocial[] } | null;
  retornoProcessamento: { cdResposta: number; descResposta: string; ocorrencias: OcorrenciaEsocial[] } | null;
  eventos: Array<{
    id: string;
    tipo: string;
    matricula: string | null;
    situacao: "assinado" | "enviado" | "aceito" | "rejeitado";
    recibo: string | null;
    descResposta: string | null;
    ocorrencias: OcorrenciaEsocial[];
  }>;
  totais: { eventos: number; aceitos: number; rejeitados: number };
}

interface SituacaoEsocial {
  leiaute: string;
  ambiente: "restrita" | "producao" | null;
  transmissaoConfigurada: boolean;
  configurado: boolean;
  certificado: { situacao: string; titular: string | null; validoAte: string | null } | null;
}

interface PreviaEsocial {
  leiaute: string;
  eventos: Array<{ evento: string; id: string; matricula: string | null }>;
  validacao: { xsdOk: boolean; erros: string[]; observacao: string };
  envios: EnvioEsocialTela[];
}

const URL_FOLHA = "/api/admin/erp/folha/competencias";
const URL_ESOCIAL = "/api/admin/erp/esocial";
const brl = (c: number) => moeda(c / 100);

export const ROTULO_ESTADO: Record<EnvioEsocialTela["estado"], string> = {
  assinado: "Assinado, aguardando envio",
  falha_envio: "Sem resposta do eSocial (reenviar)",
  recusado: "Lote recusado pelo eSocial",
  enviado: "Enviado, aguardando processamento",
  processado: "Processado: todos os eventos aceitos",
  processado_com_erros: "Processado com eventos rejeitados",
};

const ROTULO_AMBIENTE = { restrita: "produção restrita", producao: "produção" } as const;

export default function PainelRhFolhaEsocialErpKytto({ exibirToast }: PainelRhFolhaEsocialErpKyttoProps) {
  const [folhas, setFolhas] = useState<CompetenciaFolha[] | null>(null);
  const [situacao, setSituacao] = useState<SituacaoEsocial | null>(null);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [previa, setPrevia] = useState<PreviaEsocial | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    const [f, s] = await Promise.all([
      chamar<{ folhas: CompetenciaFolha[] }>(URL_FOLHA),
      chamar<SituacaoEsocial>(`${URL_ESOCIAL}/situacao`),
    ]);
    if (f.ok) setFolhas(f.dados.folhas ?? []);
    else setErro(f.erro);
    if (s.ok) setSituacao(s.dados);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const abrir = useCallback(async (competencia: string) => {
    setEscolhida(competencia);
    setPrevia(null);
    const r = await chamar<PreviaEsocial>(`${URL_FOLHA}/${competencia}/esocial`);
    if (r.ok) {
      setPrevia(r.dados);
      setErro(null);
    } else setErro(r.erro);
  }, []);

  const informar = (msg: string) => {
    setAviso(msg);
    exibirToast?.(msg);
  };

  const enviar = async (etapa: "remuneracao" | "fechamento") => {
    if (!escolhida) return;
    setOcupado(true);
    const r = await chamar<{ envios: EnvioEsocialTela[] }>(`${URL_ESOCIAL}/competencias/${escolhida}/enviar`, {
      corpo: { etapa },
    });
    setOcupado(false);
    if (r.ok) informar(`Lote recebido pelo eSocial. Protocolo ${r.dados.envios.map((e) => e.protocolo).join(", ")}.`);
    else setErro(r.erro);
    void abrir(escolhida);
  };

  const consultar = async (id: string) => {
    setOcupado(true);
    const r = await chamar<{ envio: EnvioEsocialTela }>(`${URL_ESOCIAL}/envios/${id}/consultar`, { corpo: {} });
    setOcupado(false);
    if (r.ok) informar(ROTULO_ESTADO[r.dados.envio.estado]);
    else setErro(r.erro);
    if (escolhida) void abrir(escolhida);
  };

  return (
    <div className="op-pagina">
      <section className="op-cartao">
        <h2>Folha e eSocial</h2>
        <SituacaoTransmissao situacao={situacao} />
        {erro && <p className="op-aviso erro">{erro}</p>}
        {aviso && <p className="op-aviso ok">{aviso}</p>}
        {folhas && folhas.length === 0 && (
          <p className="op-vazio">Nenhuma folha gravada no servidor. Calcule e feche a competência na folha do ERP.</p>
        )}
        {folhas && folhas.length > 0 && (
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Competência</th>
                  <th>Situação</th>
                  <th>Colaboradores</th>
                  <th>Bruto</th>
                  <th>Líquido</th>
                  <th>Pagamento</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {folhas.map((f) => (
                  <tr key={f.competencia}>
                    <td>{f.competencia}</td>
                    <td>{f.status === "fechada" ? "Fechada" : "Calculada"}</td>
                    <td className="op-num">{f.colaboradores}</td>
                    <td className="op-num">{brl(f.totais.brutoCentavos)}</td>
                    <td className="op-num">{brl(f.totais.liquidoCentavos)}</td>
                    <td>{dataBr(f.dataPagamento)}</td>
                    <td>
                      <button
                        type="button"
                        className="op-botao sec"
                        disabled={f.status !== "fechada"}
                        title={f.status !== "fechada" ? "Feche a folha antes de gerar o eSocial." : undefined}
                        onClick={() => void abrir(f.competencia)}
                      >
                        eSocial
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {escolhida && previa && (
        <section className="op-cartao">
          <h2>eSocial da competência {escolhida}</h2>
          <p>
            Leiaute {previa.leiaute}: {previa.eventos.length} eventos gerados da folha fechada.{" "}
            {previa.validacao.xsdOk ? "Validados nos XSD oficiais." : "Reprovados no XSD oficial:"}
          </p>
          {!previa.validacao.xsdOk && (
            <ul>
              {previa.validacao.erros.slice(0, 10).map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
          <div className="op-acoes">
            <button
              type="button"
              className="op-botao"
              disabled={ocupado || !previa.validacao.xsdOk}
              onClick={() => void enviar("remuneracao")}
            >
              Assinar e enviar S-1200 e S-1210
            </button>
            <button
              type="button"
              className="op-botao sec"
              disabled={ocupado || !previa.validacao.xsdOk}
              onClick={() => void enviar("fechamento")}
            >
              Assinar e enviar S-1299 (fechamento)
            </button>
          </div>
          <EnviosEsocial envios={previa.envios} ocupado={ocupado} consultar={consultar} />
        </section>
      )}
    </div>
  );
}

function SituacaoTransmissao({ situacao }: { situacao: SituacaoEsocial | null }) {
  if (!situacao) return null;
  const cert = situacao.certificado;
  return (
    <div className="op-grade">
      <div className="op-indicador">
        <strong>{situacao.ambiente ? ROTULO_AMBIENTE[situacao.ambiente] : "não configurado"}</strong>
        <span>ambiente de transmissão</span>
      </div>
      <div className="op-indicador">
        <strong>{cert?.titular ? `${cert.situacao}` : "sem certificado"}</strong>
        <span>{cert?.validoAte ? `A1 válido até ${dataBr(cert.validoAte)}` : "certificado A1 no cofre"}</span>
      </div>
      <div className="op-indicador">
        <strong>{situacao.configurado ? "cadastradas" : "pendentes"}</strong>
        <span>rubricas e lotação do eSocial</span>
      </div>
    </div>
  );
}

export function EnviosEsocial({
  envios,
  ocupado,
  consultar,
}: {
  envios: EnvioEsocialTela[];
  ocupado: boolean;
  consultar: (id: string) => void;
}) {
  if (!envios.length) return <p className="op-vazio">Nenhum lote assinado ou enviado nesta competência.</p>;
  return (
    <div className="op-tabela-rolagem">
      <table className="op-tabela">
        <thead>
          <tr>
            <th>Etapa</th>
            <th>Estado</th>
            <th>Protocolo</th>
            <th>Eventos</th>
            <th>Recibos</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {envios.map((e) => (
            <tr key={e.id}>
              <td>
                {e.etapa === "remuneracao" ? "Remuneração e pagamentos" : "Fechamento (S-1299)"} ·{" "}
                {ROTULO_AMBIENTE[e.ambiente]}
              </td>
              <td>
                {ROTULO_ESTADO[e.estado]}
                {e.retornoEnvio?.ocorrencias.map((o) => (
                  <div key={`${o.codigo}-${o.descricao}`}>{o.descricao}</div>
                ))}
              </td>
              <td>{e.protocolo ?? "sem protocolo"}</td>
              <td className="op-num">
                {e.totais.aceitos}/{e.totais.eventos} aceitos
                {e.totais.rejeitados > 0 && ` · ${e.totais.rejeitados} rejeitados`}
              </td>
              <td>
                {e.eventos.map((x) => (
                  <div key={x.id}>
                    {x.tipo} {x.matricula ?? ""}:{" "}
                    {x.recibo ?? (x.situacao === "rejeitado" ? x.descResposta : "aguardando")}
                  </div>
                ))}
              </td>
              <td>
                {e.estado === "enviado" && (
                  <button type="button" className="op-botao sec" disabled={ocupado} onClick={() => consultar(e.id)}>
                    Consultar retorno
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
