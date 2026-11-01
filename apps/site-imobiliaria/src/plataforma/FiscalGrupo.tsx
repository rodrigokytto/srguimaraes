import { Download, FileText, Plus } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar, useSite } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import FiscalImplantacao from "./FiscalImplantacao";
import "./grupo.css";
import { FiscalAutomacao, FiscalEntregas } from "./FiscalAutomacao";
import { FiscalCampos } from "./FiscalCampos";
import { FiscalContatos, type SelecaoFiscal } from "./FiscalContatos";
import { baixarArquivoFiscal, FiscalDocumentos } from "./FiscalDocumentos";

import { ConferenciaFiscal } from "./PrioridadesOperacionais";

type ResumoFiscal = Awaited<ReturnType<typeof api.fiscal.resumo.query>>;
type Recibo = ResumoFiscal["recibos"][number];
const valor = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const ESTADO: Record<string, string> = {
  rascunho: "Rascunho",
  confirmado: "Pagamento declarado",
  cancelado: "Cancelado",
  enviando: "Enviando",
  processando: "Processando no provedor",
  autorizada: "Autorizada pelo provedor",
  rejeitada: "Rejeitada",
  incerta: "Resultado a conciliar",
  cancelada: "Cancelada",
};
function campo(f: FormData, nome: string) {
  return String(f.get(nome) ?? "").trim();
}
function centavos(texto: string) {
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(texto))
    throw new Error("Informe o valor em reais, por exemplo 1.250,50.");
  const n = Math.round(Number(texto.replace(/\./g, "").replace(",", ".")) * 100);
  if (!Number.isSafeInteger(n) || n <= 0) throw new Error("Valor inválido.");
  return n;
}

export default function FiscalGrupo() {
  const [aba, setAba] = useState<"recibos" | "nfse" | "entregas" | "documentos">("recibos");
  const [formulario, setFormulario] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const r = useCarregar(() => api.fiscal.resumo.query({ site: SITE }), []);
  const acao = async (executar: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      const resultado = await executar();
      setMensagem(typeof resultado === "string" ? resultado : sucesso);
      r.recarregar();
    } catch (e) {
      setErro(e instanceof Error && e.name === "Error" ? e.message : mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  const baixar = (id: string) =>
    acao(async () => {
      const arquivo = await api.fiscal.recibos.pdf.query({ site: SITE, id });
      const bytes = Uint8Array.from(atob(arquivo.base64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = arquivo.nome;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "PDF preparado.");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando documentos e requisitos de emissão…" />;
  const d = r.dados;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Documentos da imobiliária</span>
          <h1>NFS-e e recibos</h1>
          <p>Cadastros, documentos, pagamentos e entregas por e-mail no mesmo sistema.</p>
        </div>
        {(aba === "recibos" || aba === "nfse") && (
          <button type="button" className="plat-botao" onClick={() => setFormulario(!formulario)}>
            <Plus size={16} aria-hidden="true" />
            {formulario ? "Fechar formulário" : aba === "recibos" ? "Novo recibo" : "Nova NFS-e"}
          </button>
        )}
      </header>
      <p className="grupo-aviso">
        {d.modo === "memoria"
          ? "Ambiente temporário: rascunhos desaparecem ao reiniciar. A transmissão de NFS-e exige banco persistente."
          : "Documentos armazenados em Postgres com isolamento por empresa e tenant."}{" "}
        Ambiente fiscal: <strong>{d.ambienteFiscal}</strong>. Recibo não substitui nota fiscal.
      </p>
      <section className="grupo-cartao" aria-label="Prontidão fiscal por documento">
        <h2>Prontidão fiscal desta empresa</h2>
        <p>
          Diagnóstico da configuração, sem consulta de conexão ao autorizador. Configuração não comprova autorização de
          nota. Recibo não substitui documento fiscal.
        </p>
        {(d.prontidao ?? []).map((item) => (
          <details key={item.id}>
            <summary style={{ minHeight: 44, cursor: "pointer" }}>
              {item.nome} ·{" "}
              {
                (
                  {
                    nao_implementado: "Integração ainda não implementada",
                    pendente: "Configuração pendente",
                    homologacao_configurada: "Configurada em homologação",
                    producao_configurada: "Configuração de produção disponível; conferir emissão",
                  } as Record<string, string>
                )[item.estado]
              }
            </summary>
            <p>{item.autoridade}</p>
            {item.pendencias.length ? (
              <ul>
                {item.pendencias.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            ) : (
              <p>
                Sem bloqueios de configuração detectados. A emissão depende da validação do documento e da resposta do
                autorizador.
              </p>
            )}
          </details>
        ))}
      </section>
      <FiscalImplantacao />
      <ConferenciaFiscal
        dados={d}
        abrir={(aba) => {
          setAba(aba);
          setFormulario(false);
        }}
      />
      <FiscalAutomacao resumo={d} ocupado={ocupado} acao={acao} />
      <fieldset className="grupo-modo" aria-label="Tipo de documento">
        <button
          type="button"
          className="plat-botao sec"
          aria-pressed={aba === "recibos"}
          onClick={() => {
            setAba("recibos");
            setFormulario(false);
          }}
        >
          Recibos ({d.recibos.length})
        </button>
        <button
          type="button"
          className="plat-botao sec"
          aria-pressed={aba === "nfse"}
          onClick={() => {
            setAba("nfse");
            setFormulario(false);
          }}
        >
          NFS-e ({d.notas.length})
        </button>
        <button
          type="button"
          className="plat-botao sec"
          aria-pressed={aba === "entregas"}
          onClick={() => {
            setAba("entregas");
            setFormulario(false);
          }}
        >
          Entregas ({d.entregas.length})
        </button>
        <button
          type="button"
          className="plat-botao sec"
          aria-pressed={aba === "documentos"}
          onClick={() => {
            setAba("documentos");
            setFormulario(false);
          }}
        >
          Outros documentos ({d.documentos.length})
        </button>
      </fieldset>
      {mensagem && <p role="status">{mensagem}</p>}
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      {aba === "nfse" && d.pendenciasNfse.length > 0 && (
        <section className="grupo-cartao grupo-fiscal-pendencias">
          <h2>O que falta para transmitir a NFS-e</h2>
          <ul>
            {d.pendenciasNfse.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p className="grupo-ajuda">
            Adaptador municipal Focus disponível para configuração. Nenhuma contratação, certificado ou homologação foi
            presumida. Não coloque credenciais ou certificados nos formulários de documento.
          </p>
        </section>
      )}
      {formulario && (aba === "recibos" || aba === "nfse") && (
        <FormularioDocumento
          key={aba}
          tipo={aba}
          resumo={d}
          ocupado={ocupado}
          aoSalvar={async (enviar) => {
            let salvo = false;
            await acao(async () => {
              await enviar();
              salvo = true;
            }, "Rascunho salvo. Confira os dados antes de qualquer confirmação ou envio.");
            if (salvo) setFormulario(false);
          }}
        />
      )}
      {aba === "entregas" ? (
        <FiscalEntregas resumo={d} ocupado={ocupado} acao={acao} />
      ) : aba === "documentos" ? (
        <FiscalDocumentos resumo={d} ocupado={ocupado} acao={acao} />
      ) : aba === "recibos" ? (
        <section className="grupo-documentos" aria-label="Recibos">
          {d.recibos.length ? (
            [...d.recibos]
              .reverse()
              .map((recibo) => (
                <CartaoRecibo
                  key={recibo.id}
                  recibo={recibo}
                  podeConfirmar={d.confirmacaoReciboDisponivel}
                  ocupado={ocupado}
                  aoBaixar={() => baixar(recibo.id)}
                  temEntrega={d.entregas.some((e) => e.tipo === "recibo" && e.documentoId === recibo.id)}
                  aoExecutar={acao}
                />
              ))
          ) : (
            <div className="grupo-cartao">
              <FileText aria-hidden="true" />
              <h2>Nenhum recibo registrado</h2>
              <p>
                Crie o rascunho com emitente, pagador, valor e referência. A quitação só é registrada depois da
                conferência do pagamento pela equipe.
              </p>
            </div>
          )}
        </section>
      ) : (
        <section className="grupo-documentos" aria-label="Notas de serviço">
          {d.notas.length ? (
            [...d.notas].reverse().map((n) => (
              <article className="grupo-cartao" key={n.id}>
                <div className="grupo-recibo-resumo">
                  <div>
                    <span className={`grupo-status ${n.estado}`}>{ESTADO[n.estado]}</span>
                    <h3>{n.tomador.nome}</h3>
                    <p>{n.discriminacao}</p>
                  </div>
                  <strong>{valor(n.valorCentavos)}</strong>
                </div>
                <p>
                  Referência: {n.id} · {n.ambiente}
                  {n.numero ? ` · NFS-e ${n.numero}` : ""}
                </p>
                {n.mensagem && <p className="grupo-ajuda">{n.mensagem}</p>}
                <div className="grupo-acoes">
                  {n.estado === "rascunho" ? (
                    <button
                      type="button"
                      className="plat-botao"
                      disabled={ocupado || d.pendenciasNfse.length > 0}
                      onClick={() =>
                        acao(
                          () => api.fiscal.nfse.enviar.mutate({ site: SITE, id: n.id }),
                          "Solicitação registrada. Confira o retorno do provedor.",
                        )
                      }
                    >
                      {n.ambiente === "homologacao" ? "Enviar para homologação" : "Solicitar emissão em produção"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="plat-botao sec"
                      disabled={ocupado}
                      onClick={() =>
                        acao(
                          () => api.fiscal.nfse.consultar.mutate({ site: SITE, id: n.id }),
                          "Retorno atualizado pela referência original.",
                        )
                      }
                    >
                      Consultar no provedor
                    </button>
                  )}
                </div>
                {n.estado === "autorizada" && !d.entregas.some((e) => e.tipo === "nfse" && e.documentoId === n.id) && (
                  <button
                    type="button"
                    className="plat-botao sec"
                    disabled={ocupado}
                    onClick={() =>
                      acao(
                        () => api.fiscal.entregas.preparar.mutate({ site: SITE, tipo: "nfse", id: n.id }),
                        "Entrega preparada. Confira o destinatário na aba Entregas.",
                      )
                    }
                  >
                    Preparar envio por e-mail
                  </button>
                )}
                {n.estado === "autorizada" && (
                  <button
                    type="button"
                    className="plat-botao sec"
                    disabled={ocupado}
                    onClick={() =>
                      acao(async () => {
                        for (const arquivo of await api.fiscal.nfse.arquivos.query({ site: SITE, id: n.id }))
                          baixarArquivoFiscal(arquivo);
                      }, "Arquivos fiscais preparados.")
                    }
                  >
                    Baixar PDF e XML oficiais
                  </button>
                )}
                <details>
                  <summary>Histórico do documento</summary>
                  <ul>
                    {n.historico.map((e) => (
                      <li key={`${e.em}-${e.acao}-${e.autor}`}>
                        {new Date(e.em).toLocaleString("pt-BR")} · {e.acao} · {e.autor}
                      </li>
                    ))}
                  </ul>
                </details>
              </article>
            ))
          ) : (
            <div className="grupo-cartao">
              <h2>Nenhuma NFS-e registrada</h2>
              <p>
                Os parâmetros do serviço e do emitente devem ser fornecidos pela contabilidade. O sistema não escolhe
                alíquotas ou códigos tributários automaticamente.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function CartaoRecibo({
  recibo: r,
  ocupado,
  podeConfirmar,
  temEntrega,
  aoBaixar,
  aoExecutar,
}: {
  recibo: Recibo;
  ocupado: boolean;
  podeConfirmar: boolean;
  temEntrega: boolean;
  aoBaixar: () => void;
  aoExecutar: (executar: () => Promise<unknown>, sucesso: string) => Promise<void>;
}) {
  const [pagoEm, setPagoEm] = useState("");
  const [comprovante, setComprovante] = useState("");
  const [motivo, setMotivo] = useState("");
  return (
    <article className="grupo-cartao">
      <div className="grupo-recibo-resumo">
        <div>
          <span className={`grupo-status ${r.estado}`}>{ESTADO[r.estado]}</span>
          <h3>
            {r.numero ? `Recibo ${r.numero}` : "Rascunho de recibo"} · {r.pagador.nome}
          </h3>
          <p>{r.referente}</p>
        </div>
        <strong>{valor(r.valorCentavos)}</strong>
      </div>
      <p className="grupo-ajuda">
        Competência {r.competencia} · {r.categoria} · Emitente: {r.emitente.nome}
      </p>
      <div className="grupo-acoes">
        <button type="button" className="plat-botao sec peq" onClick={aoBaixar} disabled={ocupado}>
          <Download size={15} aria-hidden="true" />
          Baixar PDF
        </button>
      </div>
      {r.estado === "confirmado" && !temEntrega && (
        <button
          type="button"
          className="plat-botao sec"
          disabled={ocupado}
          onClick={() =>
            aoExecutar(
              () => api.fiscal.entregas.preparar.mutate({ site: SITE, tipo: "recibo", id: r.id }),
              "Entrega preparada. Confira o contato na aba Entregas.",
            )
          }
        >
          Preparar envio por e-mail
        </button>
      )}
      {r.estado === "rascunho" && (
        <form
          className="grupo-acoes"
          onSubmit={(e) => {
            e.preventDefault();
            aoExecutar(
              () => api.fiscal.recibos.confirmar.mutate({ site: SITE, id: r.id, pagoEm, comprovante }),
              "Pagamento declarado e recibo numerado. Isso não representa conciliação bancária automática.",
            );
          }}
        >
          <label>
            Data do pagamento
            <input type="date" required value={pagoEm} onChange={(e) => setPagoEm(e.target.value)} />
          </label>
          <label>
            Referência do comprovante
            <input
              minLength={8}
              maxLength={200}
              required
              value={comprovante}
              onChange={(e) => setComprovante(e.target.value)}
            />
          </label>
          <button className="plat-botao peq" type="submit" disabled={ocupado || !podeConfirmar}>
            Confirmar pagamento declarado
          </button>
          {!podeConfirmar && (
            <p className="grupo-ajuda">Confirmação indisponível no ambiente publicado sem banco persistente.</p>
          )}
        </form>
      )}
      {r.estado !== "cancelado" && (
        <details>
          <summary>Cancelar recibo ou rascunho</summary>
          <form
            className="grupo-acoes"
            onSubmit={(e) => {
              e.preventDefault();
              aoExecutar(
                () => api.fiscal.recibos.cancelar.mutate({ site: SITE, id: r.id, motivo }),
                "Cancelamento registrado, preservando número e histórico.",
              );
            }}
          >
            <label>
              Motivo obrigatório
              <input
                minLength={10}
                maxLength={500}
                required
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
              />
            </label>
            <button className="plat-botao sec peq" disabled={ocupado} type="submit">
              Registrar cancelamento
            </button>
          </form>
        </details>
      )}
      <details>
        <summary>Histórico e integridade</summary>
        <ul>
          {r.historico.map((e) => (
            <li key={`${e.em}-${e.acao}-${e.autor}`}>
              {new Date(e.em).toLocaleString("pt-BR")} · {e.acao} · {e.autor}
              {e.motivo ? ` · ${e.motivo}` : ""}
            </li>
          ))}
        </ul>
        {r.hash && (
          <p style={{ overflowWrap: "anywhere" }}>
            SHA-256: {r.hash}. Verificação de integridade, sem assinatura digital.
          </p>
        )}
      </details>
    </article>
  );
}

function FormularioDocumento({
  resumo,
  tipo,
  ocupado,
  aoSalvar,
}: {
  resumo: ResumoFiscal;
  tipo: "recibos" | "nfse";
  ocupado: boolean;
  aoSalvar: (enviar: () => Promise<unknown>) => Promise<void>;
}) {
  const site = useSite();
  const chave = useRef(crypto.randomUUID());
  const [selecao, setSelecao] = useState<SelecaoFiscal | null>(null);
  const [erro, setErro] = useState("");
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro("");
    const f = new FormData(e.currentTarget);
    try {
      const emitente = { nome: campo(f, "emitente"), cnpj: campo(f, "cnpj") };
      const valorCentavos = centavos(campo(f, "valor"));
      const destinatario = selecao
        ? { pessoaId: selecao.pessoa.id, contatoId: selecao.contatoId, nome: selecao.pessoa.nome }
        : campo(f, "email")
          ? { nome: campo(f, "pagador"), email: campo(f, "email") }
          : undefined;
      if (tipo === "recibos")
        await aoSalvar(() =>
          api.fiscal.recibos.criar.mutate({
            site: SITE,
            dados: {
              chave: chave.current,
              emitente,
              pagador: { nome: campo(f, "pagador"), documento: campo(f, "documento") },
              destinatario,
              direcao: campo(f, "direcao") as "recebimento" | "pagamento",
              valorCentavos,
              referente: campo(f, "referente"),
              competencia: campo(f, "competencia"),
              categoria: campo(f, "categoria") as Recibo["categoria"],
            },
          }),
        );
      else
        await aoSalvar(() =>
          api.fiscal.nfse.criar.mutate({
            site: SITE,
            dados: {
              chave: chave.current,
              emitente,
              destinatario,
              tomador: {
                nome: campo(f, "pagador"),
                documento: campo(f, "documento"),
                ...(campo(f, "email") ? { email: campo(f, "email") } : {}),
              },
              valorCentavos,
              inscricaoMunicipal: campo(f, "inscricao"),
              codigoMunicipio: campo(f, "municipio"),
              discriminacao: campo(f, "referente"),
              itemListaServico: campo(f, "item"),
              codigoTributarioMunicipio: campo(f, "codigoServico"),
              aliquotaIss: Number(campo(f, "aliquota")),
              issRetido: campo(f, "retido") === "sim",
              optanteSimples: campo(f, "simples") === "sim",
              naturezaOperacao: Number(campo(f, "natureza")),
              dataEmissao: new Date().toISOString(),
            },
          }),
        );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Confira os campos.");
    }
  };
  return (
    <section className="grupo-cartao">
      <h2>{tipo === "recibos" ? "Preparar recibo" : "Preparar NFS-e"}</h2>
      <p className="grupo-ajuda">
        Os dados são gravados como rascunho. Confirmação de pagamento e envio fiscal são ações separadas.
      </p>
      <form className="grupo-form" onSubmit={enviar}>
        <FiscalContatos
          aoSelecionar={setSelecao}
          empresaId={resumo.empresa.id}
          disponivel={resumo.cadastroDisponivel}
        />
        <label>
          Nome / razão social do emitente
          <input
            name="emitente"
            required
            maxLength={160}
            defaultValue={resumo.perfil?.emitente.nome ?? site.marca.nome}
          />
        </label>
        <label>
          CNPJ do emitente
          <input name="cnpj" required maxLength={20} inputMode="numeric" defaultValue={resumo.perfil?.emitente.cnpj} />
        </label>
        <div className="grupo-form inteiro" key={selecao?.pessoa.id ?? "manual"}>
          <label>
            {tipo === "recibos" ? "Pagador ou beneficiário" : "Tomador do serviço"}
            <input
              name="pagador"
              required
              minLength={2}
              maxLength={160}
              defaultValue={selecao?.pessoa.nome}
              readOnly={!!selecao}
            />
          </label>
          <label>
            CPF/CNPJ do pagador ou tomador
            <input
              name="documento"
              required
              maxLength={20}
              defaultValue={selecao?.pessoa.documento ?? ""}
              readOnly={!!selecao}
            />
          </label>
        </div>
        {!selecao && (
          <label>
            E-mail para envio automático (opcional)
            <input name="email" type="email" maxLength={160} />
          </label>
        )}
        {tipo === "recibos" && (
          <label>
            Direção do documento
            <select name="direcao" defaultValue="recebimento">
              <option value="recebimento">Recebimento — cliente pagou à empresa</option>
              <option value="pagamento">Pagamento — empresa pagou ao beneficiário</option>
            </select>
          </label>
        )}
        <label>
          Valor em reais
          <input name="valor" inputMode="decimal" placeholder="1.250,50" required />
        </label>
        {tipo === "recibos" ? (
          <>
            <label>
              Competência
              <input type="month" name="competencia" required />
            </label>
            <label>
              Categoria
              <select name="categoria" required defaultValue="">
                <option value="" disabled>
                  Selecione
                </option>
                <option value="comissao">Comissão</option>
                <option value="administracao">Administração</option>
                <option value="aluguel">Aluguel</option>
                <option value="caucao">Caução</option>
                <option value="outro">Outro</option>
              </select>
            </label>
          </>
        ) : (
          <FiscalCampos servico={resumo.perfil?.servico} />
        )}
        <label className="inteiro">
          {tipo === "recibos" ? "Referência do pagamento" : "Discriminação do serviço"}
          <textarea name="referente" required minLength={tipo === "nfse" ? 10 : 5} maxLength={3000} rows={4} />
        </label>
        {erro && (
          <p className="grupo-erro inteiro" role="alert">
            {erro}
          </p>
        )}
        <div className="inteiro">
          <button className="plat-botao" type="submit" disabled={ocupado}>
            {ocupado ? "Salvando…" : "Salvar rascunho"}
          </button>
        </div>
      </form>
    </section>
  );
}
