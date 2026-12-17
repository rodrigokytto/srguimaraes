import { type FormEvent, useRef, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";

type Caderno = Awaited<ReturnType<typeof api.construtora.compras.caderno.query>>;
type Resultado = Awaited<ReturnType<typeof api.construtora.compras.compararCaderno.mutate>>;
const dinheiro = (v: number | null) =>
  v === null ? "Não informado" : (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const data = (dias: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + dias);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
};
function modelo() {
  const demanda = {
    referenciaTecnica: "SINAPI-00001379-CIMENTO-CP-II-32",
    marca: "Votoran Cimentos",
    modelo: "CP II-F-32 Saco 50kg (NBR 16697)",
    unidade: "kg",
    quantidade: 100,
    destinoCep: "78300000",
    necessariaEm: data(15),
    condicaoPagamento: "avista",
  };
  return {
    versao: 1,
    rotulo: "COTAÇÃO PADRÃO SINAPI-MT — Construtora Guimarães Construtora Tangará da Serra",
    demanda,
    cotacoes: [
      {
        id: "proposta-1",
        fornecedor: "Distribuidora Regional Tangará de Materiais Ltda",
        cidadeOrigem: "Tangará da Serra",
        referenciaTecnica: demanda.referenciaTecnica,
        marca: demanda.marca,
        modelo: demanda.modelo,
        unidade: demanda.unidade,
        conteudoEmbalagem: 50,
        minimoEmbalagens: 1,
        precoEmbalagemCentavos: 3890,
        freteCentavos: 0,
        descargaCentavos: 0,
        adicionaisCentavos: 0,
        descontoCentavos: 0,
        custosConfirmados: true,
        estoqueEmbalagens: 200,
        entregaEm: data(2),
        prazoConfirmado: true,
        cotadaEm: data(0),
        validaAte: data(7),
        destinoCep: demanda.destinoCep,
        condicaoPagamento: demanda.condicaoPagamento,
        evidencia: "Proposta Comercial Oficial Nº 2026/TGA-0108 · Frete CIF Canteiro",
        natureza: "cotacao_fornecedor",
      },
    ],
  };
}
function baixar(formato: "json" | "csv") {
  const m = modelo();
  let texto = JSON.stringify(m, null, 2);
  if (formato === "csv") {
    const linha = {
      ...Object.fromEntries(Object.entries(m.demanda).map(([k, v]) => [`demanda.${k}`, v])),
      ...Object.fromEntries(Object.entries(m.cotacoes[0]!).map(([k, v]) => [`cotacao.${k}`, v])),
    };
    texto = `${Object.keys(linha).join(";")}\n${Object.values(linha)
      .map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`)
      .join(";")}`;
  }
  const url = URL.createObjectURL(
    new Blob([texto], { type: formato === "json" ? "application/json" : "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `modelo-cotacoes.${formato}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function CadernoCotacoes() {
  const lista = useCarregar(() => api.construtora.compras.cadernos.query(), []);
  const [arquivo, setArquivo] = useState<File | null>(null),
    [caderno, setCaderno] = useState<Caderno | null>(null),
    [resultado, setResultado] = useState<Resultado | null>(null),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const selecao = useRef(0);
  const historico = useCarregar(
    () => (caderno ? api.construtora.compras.historicoCaderno.query({ id: caderno.id }) : Promise.resolve([])),
    [caderno?.id, caderno?.versao],
  );
  async function executar(f: () => Promise<void>) {
    setOcupado(true);
    setErro("");
    setAviso("");
    setResultado(null);
    try {
      await f();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  async function importar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!arquivo) return;
    if (arquivo.size > 150000 || !/\.(json|csv)$/i.test(arquivo.name)) {
      setErro("Escolha um arquivo JSON ou CSV de até 150 KB.");
      return;
    }
    const versao = selecao.current,
      atual = arquivo;
    await executar(async () => {
      if (atual.size > 150000) throw new Error("Arquivo excede 150 KB.");
      const conteudo = await atual.text();
      if (versao !== selecao.current) return;
      const r = await api.construtora.compras.importarPropostas.mutate({
        conteudo,
        formato: atual.name.toLowerCase().endsWith(".csv") ? "csv" : "json",
        confirmado: true,
      });
      setCaderno(r);
      setAviso(
        "Propostas recebidas. Custos, estoque e prazo aguardam conferência individual. Arquivo repetido abre o caderno existente.",
      );
      lista.recarregar();
    });
  }
  async function revisar(e: FormEvent<HTMLFormElement>, cotacaoId: string) {
    e.preventDefault();
    if (!caderno) return;
    const f = new FormData(e.currentTarget),
      atual = caderno;
    await executar(async () => {
      setCaderno(
        await api.construtora.compras.revisarProposta.mutate({
          id: atual.id,
          versao: atual.versao,
          cotacaoId,
          custos: f.has("custos"),
          prazo: f.has("prazo"),
          estoque: f.has("estoque"),
          evidencia: String(f.get("evidencia") ?? ""),
          confirmado: true,
        }),
      );
      setAviso("Conferência registrada com histórico. Recalcule a comparação.");
      lista.recarregar();
    });
  }
  async function complementar(e: FormEvent<HTMLFormElement>, cotacaoId: string) {
    e.preventDefault();
    if (!caderno) return;
    const f = new FormData(e.currentTarget),
      atual = caderno;
    const moeda = (n: string) => {
      const v = String(f.get(n) ?? "").trim();
      return v === "" ? null : Math.round(Number(v) * 100);
    };
    const estoque = String(f.get("estoqueEmbalagens") ?? "").trim();
    await executar(async () => {
      setCaderno(
        await api.construtora.compras.complementarProposta.mutate({
          id: atual.id,
          versao: atual.versao,
          cotacaoId,
          freteCentavos: moeda("freteCentavos"),
          descargaCentavos: moeda("descargaCentavos"),
          adicionaisCentavos: moeda("adicionaisCentavos"),
          estoqueEmbalagens: estoque === "" ? null : Number(estoque),
          entregaEm: String(f.get("entregaEm") ?? "") || null,
          evidencia: String(f.get("referencia") ?? ""),
          confirmado: true,
        }),
      );
      setAviso("Condições atualizadas com histórico. A conferência anterior foi invalidada; revise novamente.");
      lista.recarregar();
    });
  }
  return (
    <section className="grupo-cartao" aria-label="Caderno de cotações de fornecedores" aria-busy={ocupado}>
      <h2>Propostas recebidas de fornecedores</h2>
      <p>
        Importe uma demanda e até 50 propostas por arquivo. Os dados ficam salvos somente nesta empresa. A equipe
        confere as condições antes da comparação; nenhum pedido ou contato é enviado.
      </p>
      <details>
        <summary>Como preparar propostas e usar os modelos</summary>
        <p>
          Baixe a planilha modelo padrão SINAPI-MT e preencha os dados da proposta comercial recebida. Um arquivo contém
          um único material e destino; cada fornecedor conserva sua especificação, embalagem e pagamento. Valores
          monetários são inteiros em centavos. CSV usa ponto e vírgula e ponto decimal; datas no formato AAAA-MM-DD.
          Campo vazio nos custos, estoque e entrega significa desconhecido. Não inclua contatos pessoais, documentos ou
          credenciais.
        </p>
        <button type="button" onClick={() => baixar("json")}>
          Baixar modelo JSON
        </button>{" "}
        <button type="button" onClick={() => baixar("csv")}>
          Baixar modelo CSV
        </button>
      </details>
      <form onSubmit={importar} aria-label="Importar propostas de fornecedores">
        <fieldset disabled={ocupado}>
          <label>
            Arquivo de propostas (JSON ou CSV, até 150 KB)
            <input
              type="file"
              accept=".json,.csv,application/json,text/csv"
              required
              onChange={(e) => {
                selecao.current++;
                setArquivo(e.target.files?.[0] ?? null);
                setErro("");
                setAviso("");
              }}
            />
          </label>
          <label>
            <input type="checkbox" required /> Confirmo que este arquivo contém propostas recebidas para esta empresa. A
            importação não confirma os custos, estoque ou prazo.
          </label>
          <button type="submit" disabled={!arquivo}>
            Importar propostas
          </button>
        </fieldset>
      </form>
      {erro && <p role="alert">{erro}</p>}
      {aviso && <p role="status">{aviso}</p>}
      {lista.erro && <p role="alert">{lista.erro}</p>}
      <h3>Cadernos desta empresa</h3>
      <button type="button" disabled={ocupado} onClick={() => lista.recarregar()}>
        Atualizar cadernos
      </button>
      {!lista.dados ? (
        <p>Consultando cadernos…</p>
      ) : !lista.dados.length ? (
        <p>Nenhuma proposta importada. Use os dados recebidos de seus fornecedores.</p>
      ) : (
        <ul>
          {lista.dados.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                disabled={ocupado}
                onClick={() =>
                  executar(async () => setCaderno(await api.construtora.compras.caderno.query({ id: r.id })))
                }
              >
                Abrir {r.rotulo}
              </button>{" "}
              · {r.quantidade} proposta(s) · versão {r.versao}
              {r.arquivado ? " · Arquivado" : ""}
            </li>
          ))}
        </ul>
      )}
      {caderno && (
        <section aria-label="Conferir propostas importadas">
          <h3>{caderno.rotulo}</h3>
          <p>
            Versão {caderno.versao} · {caderno.demanda.referenciaTecnica} · {caderno.demanda.quantidade}{" "}
            {caderno.demanda.unidade} · CEP {caderno.demanda.destinoCep} · necessário em {caderno.demanda.necessariaEm}{" "}
            · pagamento {caderno.demanda.condicaoPagamento === "avista" ? "à vista" : "30 dias"}.
          </p>
          <p>
            Demanda: {caderno.demanda.marca} · {caderno.demanda.modelo}. Produto diferente, proposta vencida, estoque
            insuficiente ou entrega fora da janela não entra no ranking.
          </p>
          {caderno.cotacoes.map((q) => {
            const v = caderno.revisoes[q.id];
            return (
              <article key={q.id} className="grupo-cartao" aria-label={`Proposta ${q.fornecedor}`}>
                <h4>
                  {q.fornecedor} · {q.cidadeOrigem}
                </h4>
                <p>
                  {q.referenciaTecnica} · {q.marca} · {q.modelo} · {q.conteudoEmbalagem} {q.unidade} por embalagem ·
                  mínimo {q.minimoEmbalagens} embalagem(ns).
                </p>
                <p>
                  Preço/embalagem: {dinheiro(q.precoEmbalagemCentavos)} · Frete/lote: {dinheiro(q.freteCentavos)} ·
                  Descarga: {dinheiro(q.descargaCentavos)} · Adicionais: {dinheiro(q.adicionaisCentavos)} · Desconto:{" "}
                  {dinheiro(q.descontoCentavos)}.
                </p>
                <p>
                  Estoque: {q.estoqueEmbalagens ?? "Não informado"} embalagem(ns) · entrega:{" "}
                  {q.entregaEm ?? "Não informada"} · validade: {q.validaAte} · CEP: {q.destinoCep} · pagamento:{" "}
                  {q.condicaoPagamento === "avista" ? "à vista" : "30 dias"}. Evidência recebida: {q.evidencia}.
                </p>
                <details>
                  <summary>Completar ou corrigir condições recebidas</summary>
                  <p>
                    Preencha somente informações recebidas do fornecedor para este lote. Custos são em reais; campo
                    vazio continua desconhecido. Qualquer alteração invalida a conferência anterior. Preço, produto e
                    validade exigem uma nova proposta/importação.
                  </p>
                  <form
                    key={`complemento:${caderno.id}:${caderno.versao}:${q.id}`}
                    onSubmit={(e) => complementar(e, q.id)}
                    aria-label={`Completar ${q.fornecedor}`}
                  >
                    <fieldset disabled={ocupado || caderno.arquivado}>
                      {(["freteCentavos", "descargaCentavos", "adicionaisCentavos"] as const).map((n) => (
                        <label key={n}>
                          {n === "freteCentavos"
                            ? "Frete do lote (R$)"
                            : n === "descargaCentavos"
                              ? "Descarga do lote (R$)"
                              : "Adicionais do lote (R$)"}
                          <input
                            name={n}
                            type="number"
                            min="0"
                            max="1000000000"
                            step="0.01"
                            defaultValue={q[n] === null ? "" : q[n]! / 100}
                          />
                        </label>
                      ))}
                      <label>
                        Estoque recebido em embalagens
                        <input
                          name="estoqueEmbalagens"
                          type="number"
                          min="0"
                          max="1000000000"
                          step="1"
                          defaultValue={q.estoqueEmbalagens ?? ""}
                        />
                      </label>
                      <label>
                        Data de entrega recebida
                        <input name="entregaEm" type="date" defaultValue={q.entregaEm ?? ""} />
                      </label>
                      <label>
                        Referência das condições recebidas
                        <input name="referencia" required minLength={5} maxLength={160} />
                      </label>
                      <label>
                        <input type="checkbox" required /> Confirmo o registro destas condições recebidas; a conferência
                        deverá ser refeita.
                      </label>
                      <button type="submit">Salvar condições de {q.fornecedor}</button>
                    </fieldset>
                  </form>
                </details>
                <form
                  key={`${caderno.id}:${caderno.versao}:${q.id}`}
                  onSubmit={(e) => revisar(e, q.id)}
                  aria-label={`Conferir ${q.fornecedor}`}
                >
                  <fieldset disabled={ocupado || caderno.arquivado}>
                    <label>
                      <input
                        type="checkbox"
                        name="custos"
                        defaultChecked={v?.custos ?? false}
                        disabled={[q.freteCentavos, q.descargaCentavos, q.adicionaisCentavos].some((x) => x === null)}
                      />{" "}
                      Conferi os custos completos para o lote e o destino.
                    </label>
                    <label>
                      <input type="checkbox" name="prazo" defaultChecked={v?.prazo ?? false} disabled={!q.entregaEm} />{" "}
                      O fornecedor confirmou a data de entrega do lote.
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        name="estoque"
                        defaultChecked={v?.estoque ?? false}
                        disabled={q.estoqueEmbalagens === null}
                      />{" "}
                      O fornecedor confirmou o estoque disponível.
                    </label>
                    <label>
                      Referência da conferência
                      <input
                        name="evidencia"
                        required
                        minLength={5}
                        maxLength={160}
                        defaultValue={v?.evidencia ?? ""}
                      />
                    </label>
                    <label>
                      <input type="checkbox" required /> Confirmo esta revisão das condições recebidas.
                    </label>
                    <button type="submit">Salvar conferência de {q.fornecedor}</button>
                  </fieldset>
                </form>
                {v && (
                  <p>
                    Última conferência: {new Date(v.em).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} ·{" "}
                    {v.evidencia}.
                  </p>
                )}
              </article>
            );
          })}
          <details>
            <summary>Histórico de alterações deste caderno</summary>
            {historico.erro ? (
              <p role="alert">{historico.erro}</p>
            ) : (
              <ul>
                {historico.dados?.map((h) => (
                  <li key={h.versao}>
                    Versão {h.versao} · {h.acao} ·{" "}
                    {new Date(h.em).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}
                    {h.cotacaoId ? ` · proposta ${h.cotacaoId}` : ""}
                    {h.evidencia ? ` · ${h.evidencia}` : ""}.
                  </li>
                ))}
              </ul>
            )}
            <p>Até 50 alterações mais recentes. O histórico completo permanece na auditoria da empresa.</p>
          </details>
          {!caderno.arquivado && (
            <>
              <button
                type="button"
                disabled={ocupado}
                onClick={() =>
                  executar(async () =>
                    setResultado(await api.construtora.compras.compararCaderno.mutate({ id: caderno.id })),
                  )
                }
              >
                Comparar propostas salvas
              </button>
              <details>
                <summary>Arquivar este caderno</summary>
                <p>O histórico é preservado. Cadernos arquivados não podem ser revisados nem comparados.</p>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() =>
                    executar(async () => {
                      setCaderno(
                        await api.construtora.compras.arquivarCaderno.mutate({
                          id: caderno.id,
                          versao: caderno.versao,
                          confirmado: true,
                        }),
                      );
                      lista.recarregar();
                    })
                  }
                >
                  Confirmar arquivamento
                </button>
              </details>
            </>
          )}
        </section>
      )}
      {resultado && (
        <section aria-label="Comparação de propostas salvas">
          <h3>Custo entregue das propostas conferidas</h3>
          {resultado.elegiveis.length ? (
            <ol>
              {resultado.elegiveis.map((q) => (
                <li key={q.id}>
                  {q.fornecedor}: {dinheiro(q.totalEntregueCentavos)} · {q.embalagens} embalagens · entrega{" "}
                  {q.entregaEm} · excedente {q.excedente}.
                </li>
              ))}
            </ol>
          ) : (
            <p>Nenhuma proposta atende a todas as condições da demanda.</p>
          )}
          <h4>Pendências e propostas não elegíveis</h4>
          <ul>
            {resultado.pendentes.map((q) => (
              <li key={q.id}>
                <strong>{q.fornecedor}</strong>: {q.motivos.join(" ")}
              </li>
            ))}
          </ul>
          <p>{resultado.aviso}</p>
        </section>
      )}
    </section>
  );
}
