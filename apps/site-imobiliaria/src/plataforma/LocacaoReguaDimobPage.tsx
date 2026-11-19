import { useCallback, useEffect, useState } from "react";
import { baixar, chamar, dataBr, moeda } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Locação: régua de cobrança e DIMOB a partir dos contratos, cobranças e baixas do Portal. A régua registra a
 * ação com o texto pronto; o envio ao cliente sai pelo atendimento (Canais), que confere consentimento e o
 * limite de contato do grupo. A DIMOB só é gerada quando não há pendência.
 */

interface ContratoRegua {
  id: string;
  contratoCodigo: string;
  imovelCodigo: string | null;
  locatarioNome: string;
  valorAluguel: number | null;
  vencimento: string | null;
  diasAtrasoOuAntecedencia: number | null;
  estagioRegua: string;
  statusCobranca: string;
  statusRepasseProprietario: string;
  ultimasAcoes: { id: string; estagio: string; texto: string; em: string }[];
}
interface Pendencia {
  contrato: string;
  contratoId?: string;
  campo: string;
  problema: string;
}

const classeEstagio = (e: string) => (e === "Em dia" ? "bom" : e.startsWith("D-") ? "alerta" : "ruim");

export function LocacaoReguaDimobPage() {
  const [contratos, setContratos] = useState<ContratoRegua[]>([]);
  const [carregado, setCarregado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ano, setAno] = useState(new Date().getFullYear() - 1);
  const [previa, setPrevia] = useState<{ contratos: number; pendencias: Pendencia[]; pronto: boolean } | null>(null);
  const [declarante, setDeclarante] = useState({
    cnpj: "",
    nomeEmpresarial: "",
    cpfResponsavel: "",
    endereco: "",
    uf: "MT",
    codigoMunicipioRfb: "",
  });
  const [complemento, setComplemento] = useState<{ contratoId: string; dados: Record<string, string> } | null>(null);

  const carregar = useCallback(async () => {
    const r = await chamar<{ contratos: ContratoRegua[] }>("/api/locacao/regua-dimob/contratos");
    setCarregado(true);
    if (!r.ok) return setErro(r.erro);
    setContratos(r.dados.contratos);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const verPrevia = async () => {
    const r = await chamar<{ contratos: number; pendencias: Pendencia[]; pronto: boolean }>(
      `/api/locacao/regua-dimob/dimob-previa?ano=${ano}`,
    );
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setPrevia(r.dados);
  };

  const resultado = async (p: Promise<{ ok: boolean; erro?: string }>, msg: string) => {
    const r = await p;
    if (!r.ok) {
      setErro(r.erro ?? "Falha.");
      setAviso(null);
      return false;
    }
    setErro(null);
    setAviso(msg);
    return true;
  };

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Locação: régua de cobrança e DIMOB</h1>
          <p>Lê os contratos, cobranças e baixas do Portal. Contratos e repasses são cadastrados e conciliados lá.</p>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}

      <section className="op-cartao">
        <h2>Régua de cobrança</h2>
        {!carregado ? (
          <div className="op-vazio">Carregando…</div>
        ) : contratos.length === 0 ? (
          <div className="op-vazio">Nenhum contrato de locação publicado no Portal.</div>
        ) : (
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Contrato</th>
                  <th>Locatário</th>
                  <th className="op-num">Aluguel em aberto</th>
                  <th>Vencimento</th>
                  <th>Estágio</th>
                  <th>Repasse</th>
                  <th>Ações registradas</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {contratos.map((c) => (
                  <tr key={c.id}>
                    <td>
                      {c.contratoCodigo}
                      {c.imovelCodigo && <div className="op-vazio">{c.imovelCodigo}</div>}
                    </td>
                    <td>{c.locatarioNome}</td>
                    <td className="op-num">{moeda(c.valorAluguel)}</td>
                    <td>
                      {dataBr(c.vencimento)}
                      {c.diasAtrasoOuAntecedencia !== null && c.diasAtrasoOuAntecedencia > 0 && (
                        <div>{c.diasAtrasoOuAntecedencia} dias de atraso</div>
                      )}
                    </td>
                    <td>
                      <span className={`op-selo ${classeEstagio(c.estagioRegua)}`}>{c.estagioRegua}</span>
                    </td>
                    <td>{c.statusRepasseProprietario === "a_repassar" ? "A repassar" : "Repassado"}</td>
                    <td>
                      {c.ultimasAcoes.length === 0
                        ? "—"
                        : c.ultimasAcoes.map((a) => (
                            <div key={a.id} title={a.texto}>
                              {a.estagio} · {dataBr(a.em)}
                            </div>
                          ))}
                    </td>
                    <td className="op-acoes">
                      {c.valorAluguel !== null && (
                        <button
                          type="button"
                          className="op-botao sec"
                          onClick={async () => {
                            const r = await chamar<{ acao: { texto: string } }>(
                              "/api/locacao/regua-dimob/disparar-acao",
                              { corpo: { contratoId: c.id } },
                            );
                            if (!r.ok) return setErro(r.erro);
                            setErro(null);
                            setAviso(`Ação registrada. Texto para o atendimento: "${r.dados.acao.texto}"`);
                            await carregar();
                          }}
                        >
                          Registrar ação
                        </button>
                      )}
                      <button
                        type="button"
                        className="op-botao sec"
                        onClick={() =>
                          setComplemento({
                            contratoId: c.id,
                            dados: {
                              numeroContrato: "",
                              dataContrato: "",
                              locadorDocumento: "",
                              locadorNome: "",
                              locatarioDocumento: "",
                              locatarioNome: c.locatarioNome,
                              tipoImovel: "U",
                              enderecoImovel: "",
                              cep: "",
                              codigoMunicipioRfb: "",
                              uf: "MT",
                            },
                          })
                        }
                      >
                        Dados da DIMOB
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {complemento && (
        <section className="op-cartao">
          <h2>Dados da DIMOB do contrato</h2>
          <form
            className="op-form"
            onSubmit={(e) => {
              e.preventDefault();
              const d = complemento.dados;
              void resultado(
                chamar(`/api/locacao/dimob/contratos/${complemento.contratoId}`, {
                  metodo: "PUT",
                  corpo: {
                    numeroContrato: d.numeroContrato,
                    dataContrato: d.dataContrato,
                    locador: { documento: d.locadorDocumento, nome: d.locadorNome },
                    locatario: { documento: d.locatarioDocumento, nome: d.locatarioNome },
                    tipoImovel: d.tipoImovel,
                    enderecoImovel: d.enderecoImovel,
                    cep: d.cep,
                    codigoMunicipioRfb: d.codigoMunicipioRfb,
                    uf: d.uf,
                  },
                }),
                "Dados do contrato salvos.",
              ).then((ok) => ok && setComplemento(null));
            }}
          >
            {(
              [
                ["numeroContrato", "Nº do contrato (até 6)", "text"],
                ["dataContrato", "Data do contrato", "date"],
                ["locadorDocumento", "CPF/CNPJ do locador", "text"],
                ["locadorNome", "Nome do locador", "text"],
                ["locatarioDocumento", "CPF/CNPJ do locatário", "text"],
                ["locatarioNome", "Nome do locatário", "text"],
                ["enderecoImovel", "Endereço do imóvel", "text"],
                ["cep", "CEP", "text"],
                ["codigoMunicipioRfb", "Município (código RFB, 4 dígitos)", "text"],
                ["uf", "UF", "text"],
              ] as const
            ).map(([campo, rotulo, tipo]) => (
              <label key={campo}>
                {rotulo}
                <input
                  required
                  type={tipo}
                  autoComplete="off"
                  value={complemento.dados[campo] ?? ""}
                  onChange={(e) =>
                    setComplemento({ ...complemento, dados: { ...complemento.dados, [campo]: e.target.value } })
                  }
                />
              </label>
            ))}
            <label>
              Tipo do imóvel
              <select
                value={complemento.dados.tipoImovel}
                onChange={(e) =>
                  setComplemento({ ...complemento, dados: { ...complemento.dados, tipoImovel: e.target.value } })
                }
              >
                <option value="U">Urbano</option>
                <option value="R">Rural</option>
              </select>
            </label>
            <div className="op-acoes">
              <button type="submit" className="op-botao">
                Salvar
              </button>
              <button type="button" className="op-botao sec" onClick={() => setComplemento(null)}>
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="op-cartao">
        <h2>DIMOB</h2>
        <form
          className="op-form"
          onSubmit={(e) => {
            e.preventDefault();
            void resultado(
              chamar("/api/locacao/dimob/declarante", { metodo: "PUT", corpo: declarante }),
              "Declarante salvo.",
            );
          }}
        >
          {(
            [
              ["cnpj", "CNPJ do declarante"],
              ["nomeEmpresarial", "Nome empresarial"],
              ["cpfResponsavel", "CPF do responsável perante a RFB"],
              ["endereco", "Endereço"],
              ["uf", "UF"],
              ["codigoMunicipioRfb", "Município (código RFB)"],
            ] as const
          ).map(([campo, rotulo]) => (
            <label key={campo}>
              {rotulo}
              <input
                required
                autoComplete="off"
                value={declarante[campo]}
                onChange={(e) => setDeclarante({ ...declarante, [campo]: e.target.value })}
              />
            </label>
          ))}
          <div className="op-acoes">
            <button type="submit" className="op-botao sec">
              Salvar declarante
            </button>
          </div>
        </form>
        <div className="op-form">
          <label>
            Ano-calendário
            <input type="number" min={2000} max={2100} value={ano} onChange={(e) => setAno(Number(e.target.value))} />
          </label>
          <div className="op-acoes">
            <button type="button" className="op-botao sec" onClick={() => void verPrevia()}>
              Conferir pendências
            </button>
            <button
              type="button"
              className="op-botao"
              onClick={async () => {
                const r = await baixar(`/api/locacao/regua-dimob/dimob-txt?ano=${ano}`, `DIMOB_${ano}.txt`);
                if (!r.ok) {
                  setErro(r.erro);
                  const pend = r.extra?.pendencias as Pendencia[] | undefined;
                  if (pend) setPrevia({ contratos: previa?.contratos ?? 0, pendencias: pend, pronto: false });
                } else
                  setAviso(
                    "Arquivo gerado. Importe no programa da DIMOB da Receita e confira a validação antes de transmitir.",
                  );
              }}
            >
              Gerar arquivo
            </button>
          </div>
        </div>
        {previa && (
          <div className={`op-aviso ${previa.pronto ? "ok" : "info"}`}>
            {previa.contratos} contrato(s) com aluguel recebido em {ano}.{" "}
            {previa.pronto ? "Sem pendências." : `${previa.pendencias.length} pendência(s):`}
            {!previa.pronto && (
              <ul>
                {previa.pendencias.map((p) => (
                  <li key={`${p.contrato}-${p.campo}`}>
                    {p.contrato}: {p.problema}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default LocacaoReguaDimobPage;
