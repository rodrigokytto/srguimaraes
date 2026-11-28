/**
 * Telas da obra que leem e gravam no servidor (schema "construtora", por empresa):
 * almoxarifado com kardex e custo médio. Sem lançamento, a tela mostra que não há registro.
 */
import { Warehouse } from "lucide-react";
import { type FormEvent, useState } from "react";
import { fetchPainel } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });
const quando = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

interface Saldo {
  materialCodigo: string;
  descricao: string;
  unidade: string;
  saldo: number;
  custoMedioCentavos: number;
  valorTotalCentavos: number;
  estoqueMinimo: number | null;
  abaixoDoMinimo: boolean;
}
interface Movimento {
  id: string;
  tipo: string;
  quantidade: number;
  custoUnitarioCentavos: number;
  saldoApos: number;
  custoMedioAposCentavos: number;
  documento: { tipo: string; numero: number };
  notaFiscal: string | null;
  etapa: string | null;
  unidadeObra: string | null;
  responsavel: string;
  em: string;
}
interface ResumoObra {
  obraId: string;
  codigo: string;
  nome: string;
}

const ROTULO_TIPO: Record<string, string> = {
  entrada_recebimento: "Entrada (recebimento)",
  saida_requisicao: "Saída (requisição)",
  transferencia_saida: "Transferência enviada",
  transferencia_entrada: "Transferência recebida",
};

function useAcao(depois: () => void) {
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const executar = async (fn: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true);
    setAviso(null);
    try {
      await fn();
      setAviso({ ok: true, texto: sucesso });
      depois();
    } catch (e) {
      setAviso({ ok: false, texto: e instanceof Error ? e.message : "Não foi possível concluir." });
    } finally {
      setOcupado(false);
    }
  };
  return { ocupado, aviso, executar };
}

export function PainelAlmoxarifadoObra({ obraId }: { obraId: string }) {
  const saldos = useCarregar(
    () =>
      fetchPainel<{ itens: Saldo[]; valorTotalCentavos: number }>(
        `/api/construtora/almoxarifado/obras/${encodeURIComponent(obraId)}/saldos`,
      ),
    [obraId],
  );
  const obras = useCarregar(
    () => fetchPainel<{ obras: ResumoObra[] }>("/api/construtora/almoxarifado/obras"),
    [obraId],
  );
  const [material, setMaterial] = useState<string | null>(null);
  const kardex = useCarregar(
    async () =>
      material
        ? (
            await fetchPainel<{ movimentos: Movimento[] }>(
              `/api/construtora/almoxarifado/obras/${encodeURIComponent(obraId)}/kardex/${encodeURIComponent(material)}`,
            )
          ).movimentos
        : [],
    [obraId, material],
  );
  const acao = useAcao(() => {
    saldos.recarregar();
    kardex.recarregar();
  });
  const [aba, setAba] = useState<"entrada" | "saida" | "transferencia">("entrada");

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const t = (k: string) => String(f.get(k) ?? "").trim();
    const n = (k: string) => Number(String(f.get(k) ?? "").replace(",", "."));
    if (aba === "entrada") {
      const custo = t("custo");
      const item = {
        materialCodigo: t("material"),
        quantidade: n("quantidade"),
        ...(t("descricao") ? { descricao: t("descricao") } : {}),
        ...(t("unidade") ? { unidade: t("unidade") } : {}),
        ...(custo ? { custoUnitarioCentavos: Math.round(n("custo") * 100) } : {}),
      };
      void acao.executar(
        () =>
          fetchPainel("/api/construtora/almoxarifado/recebimentos", {
            method: "POST",
            body: JSON.stringify({
              obraId,
              responsavel: t("responsavel"),
              ...(t("pedido") ? { pedidoCompraId: t("pedido") } : {}),
              ...(t("nota") ? { notaFiscal: t("nota") } : {}),
              itens: [item],
            }),
          }),
        "Entrada gravada no almoxarifado da obra.",
      );
    } else if (aba === "saida") {
      void acao.executar(
        () =>
          fetchPainel("/api/construtora/almoxarifado/requisitar", {
            method: "POST",
            body: JSON.stringify({
              obraId,
              etapa: t("etapa"),
              solicitante: t("responsavel"),
              ...(t("unidadeObra") ? { unidadeObra: t("unidadeObra") } : {}),
              itens: [{ materialCodigo: t("material"), quantidade: n("quantidade") }],
            }),
          }),
        "Requisição gravada: saída pelo custo médio.",
      );
    } else {
      void acao.executar(
        () =>
          fetchPainel("/api/construtora/almoxarifado/transferencias", {
            method: "POST",
            body: JSON.stringify({
              obraOrigemId: obraId,
              obraDestinoId: t("destino"),
              responsavel: t("responsavel"),
              itens: [{ materialCodigo: t("material"), quantidade: n("quantidade") }],
            }),
          }),
        "Transferência gravada nas duas obras.",
      );
    }
  };

  if (saldos.erro) return <Erro mensagem={saldos.erro} tentar={saldos.recarregar} />;
  if (!saldos.dados) return <Carregando texto="Carregando almoxarifado da obra…" />;
  const itens = saldos.dados.itens;
  const outrasObras = (obras.dados?.obras ?? []).filter((o) => o.obraId !== obraId);

  return (
    <div className="painel-modulo-avancado">
      <h3 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <Warehouse aria-hidden="true" size={20} /> Almoxarifado da obra · kardex e custo médio ponderado
      </h3>
      <p className="grupo-ajuda">
        Saldos gravados por obra. Entradas pelo recebimento (ligado ao pedido quando informado), saídas por requisição
        de etapa e transferências entre obras da empresa. Valor em estoque: {reais(saldos.dados.valorTotalCentavos)}.
      </p>

      {itens.length === 0 ? (
        <p className="otica-vazio">Sem registro: nenhum material movimentado nesta obra.</p>
      ) : (
        <div className="otica-tabela-rolagem">
          <table className="otica-tabela">
            <caption className="so-leitor">Saldos por material</caption>
            <thead>
              <tr>
                <th>Material</th>
                <th className="num">Saldo</th>
                <th className="num">Custo médio</th>
                <th className="num">Valor</th>
                <th>Mínimo</th>
                <th>
                  <span className="so-leitor">Kardex</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {itens.map((s) => (
                <tr key={s.materialCodigo}>
                  <td>
                    <strong>{s.materialCodigo}</strong> · {s.descricao}
                  </td>
                  <td className="num">
                    {s.saldo.toLocaleString("pt-BR")} {s.unidade}
                  </td>
                  <td className="num">{reais(s.custoMedioCentavos)}</td>
                  <td className="num">{reais(s.valorTotalCentavos)}</td>
                  <td>
                    {s.estoqueMinimo === null ? "—" : `${s.estoqueMinimo} ${s.unidade}`}
                    {s.abaixoDoMinimo && <strong style={{ color: "#b91c1c" }}> · abaixo do mínimo</strong>}
                  </td>
                  <td>
                    <button type="button" className="plat-botao sec peq" onClick={() => setMaterial(s.materialCodigo)}>
                      Kardex <span className="so-leitor">{s.materialCodigo}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {material && (
        <section aria-label={`Kardex de ${material}`}>
          <h4>Kardex · {material}</h4>
          {kardex.erro && <Erro mensagem={kardex.erro} tentar={kardex.recarregar} />}
          {kardex.dados && (
            <div className="otica-tabela-rolagem">
              <table className="otica-tabela">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Movimento</th>
                    <th>Documento</th>
                    <th className="num">Quantidade</th>
                    <th className="num">Custo unit.</th>
                    <th className="num">Saldo após</th>
                    <th className="num">Custo médio após</th>
                  </tr>
                </thead>
                <tbody>
                  {kardex.dados.map((m) => (
                    <tr key={m.id}>
                      <td>{quando(m.em)}</td>
                      <td>{ROTULO_TIPO[m.tipo] ?? m.tipo}</td>
                      <td>
                        {m.documento.tipo} nº {m.documento.numero}
                        {m.notaFiscal ? ` · NF ${m.notaFiscal}` : ""}
                        {m.etapa ? ` · ${m.etapa}` : ""}
                        {m.unidadeObra ? ` · ${m.unidadeObra}` : ""}
                        <div className="grupo-ajuda">{m.responsavel}</div>
                      </td>
                      <td className="num">{m.quantidade.toLocaleString("pt-BR")}</td>
                      <td className="num">{reais(m.custoUnitarioCentavos)}</td>
                      <td className="num">{m.saldoApos.toLocaleString("pt-BR")}</td>
                      <td className="num">{reais(m.custoMedioAposCentavos)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section className="grupo-cartao" aria-label="Lançar movimento">
        <div role="tablist" aria-label="Tipo de movimento" style={{ display: "flex", gap: "0.5rem" }}>
          {(
            [
              ["entrada", "Entrada"],
              ["saida", "Requisição"],
              ["transferencia", "Transferência"],
            ] as const
          ).map(([id, nome]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={aba === id}
              className={`plat-botao peq ${aba === id ? "" : "sec"}`}
              onClick={() => setAba(id)}
            >
              {nome}
            </button>
          ))}
        </div>
        <form className="grupo-form" onSubmit={enviar} key={aba}>
          <label>
            Código do material
            <input name="material" required maxLength={60} list="almox-materiais" />
            <datalist id="almox-materiais">
              {itens.map((s) => (
                <option key={s.materialCodigo} value={s.materialCodigo}>
                  {s.descricao}
                </option>
              ))}
            </datalist>
          </label>
          <label>
            Quantidade
            <input name="quantidade" required inputMode="decimal" />
          </label>
          {aba === "entrada" && (
            <>
              <label>
                Pedido de compra (id, opcional)
                <input name="pedido" maxLength={80} />
              </label>
              <label>
                Nota fiscal informada (opcional)
                <input name="nota" maxLength={60} />
              </label>
              <label>
                Descrição (sem pedido)
                <input name="descricao" maxLength={200} />
              </label>
              <label>
                Unidade (sem pedido)
                <input name="unidade" maxLength={12} />
              </label>
              <label>
                Custo unitário R$ (sem pedido)
                <input name="custo" inputMode="decimal" />
              </label>
            </>
          )}
          {aba === "saida" && (
            <>
              <label>
                Etapa
                <input name="etapa" required maxLength={120} />
              </label>
              <label>
                Unidade ou pavimento
                <input name="unidadeObra" maxLength={60} />
              </label>
            </>
          )}
          {aba === "transferencia" && (
            <label>
              Obra de destino
              <select name="destino" required>
                <option value="">Escolha…</option>
                {outrasObras.map((o) => (
                  <option key={o.obraId} value={o.obraId}>
                    {o.codigo} · {o.nome}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            {aba === "saida" ? "Solicitante" : "Responsável"}
            <input name="responsavel" required minLength={2} maxLength={120} />
          </label>
          <div className="inteiro grupo-acoes">
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Gravar
            </button>
          </div>
          {acao.aviso && (
            <p
              role={acao.aviso.ok ? "status" : "alert"}
              className={`inteiro ${acao.aviso.ok ? "otica-ok" : "grupo-erro"}`}
            >
              {acao.aviso.texto}
            </p>
          )}
        </form>
      </section>
    </div>
  );
}

interface Recebimento {
  id: string;
  numero: number;
  obraId: string;
  pedidoCompraId: string | null;
  pedidoNumero: string | null;
  notaFiscal: string | null;
  data: string;
  itens: { materialCodigo: string; descricao: string; quantidade: number }[];
}
interface ItemPedido {
  materialCodigo: string;
  descricao: string;
  unidade: string;
  quantidade: number;
  precoUnitarioCentavos: number;
}
interface Conferencia {
  id: string;
  pedidoNumero: string;
  recebimentoNumero: number;
  notaFiscal: { numero: string };
  tolerancia: { quantidadePercentual: number; precoPercentual: number };
  situacao: "conforme" | "divergente";
  totalDivergencias: number;
  itens: {
    materialCodigo: string;
    descricao: string;
    quantidadePedido: number;
    quantidadeRecebida: number;
    quantidadeNota: number;
    precoPedidoCentavos: number | null;
    precoNotaCentavos: number | null;
    divergencias: { tipo: string; mensagem: string }[];
    situacao: "conforme" | "divergente";
  }[];
  hashSha256: string;
  carimbo:
    | { situacao: "nao_configurada" | "falhou"; mensagem: string }
    | { situacao: "aplicado"; act: string; dataHoraUtc: string; numeroSerie: string };
  em: string;
}

function textoCarimbo(c: Conferencia["carimbo"]) {
  if (c.situacao === "aplicado")
    return `Carimbo RFC 3161 da ACT ${c.act} em ${quando(c.dataHoraUtc)} (série ${c.numeroSerie}).`;
  return c.mensagem;
}

/**
 * Conferência 3 vias gravada: pedido de compra × recebimento do almoxarifado × nota fiscal informada,
 * com divergência por item e tolerância da empresa. Carimbo RFC 3161 só quando há ACT configurada.
 */
export function PainelConferenciaTresVias() {
  const recebimentos = useCarregar(
    async () =>
      (
        await fetchPainel<{ recebimentos: Recebimento[] }>("/api/construtora/almoxarifado/recebimentos")
      ).recebimentos.filter((r) => r.pedidoCompraId),
    [],
  );
  const conferencias = useCarregar(
    async () =>
      (await fetchPainel<{ conferencias: Conferencia[] }>("/api/construtora/conferencias-3vias")).conferencias,
    [],
  );
  const tolerancia = useCarregar(
    async () =>
      (
        await fetchPainel<{ tolerancia: { quantidadePercentual: number; precoPercentual: number } }>(
          "/api/construtora/conferencias-3vias/tolerancia",
        )
      ).tolerancia,
    [],
  );
  const [recebimentoId, setRecebimentoId] = useState("");
  const preparo = useCarregar(
    async () =>
      recebimentoId
        ? fetchPainel<{ recebimento: Recebimento; pedido: { id: string; numero: string; itens: ItemPedido[] } | null }>(
            `/api/construtora/almoxarifado/recebimentos/${encodeURIComponent(recebimentoId)}`,
          )
        : null,
    [recebimentoId],
  );
  const acao = useAcao(() => {
    conferencias.recarregar();
    tolerancia.recarregar();
  });

  const conferir = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const pedido = preparo.dados?.pedido;
    if (!pedido) return;
    const f = new FormData(e.currentTarget);
    const num = (k: string) => Number(String(f.get(k) ?? "").replace(",", "."));
    const chave = String(f.get("chave") ?? "").replace(/\D/g, "");
    void acao.executar(
      () =>
        fetchPainel("/api/construtora/conferencias-3vias", {
          method: "POST",
          body: JSON.stringify({
            pedidoCompraId: pedido.id,
            recebimentoId,
            notaFiscal: {
              numero: String(f.get("numero") ?? "").trim(),
              ...(chave ? { chaveAcesso: chave } : {}),
              itens: pedido.itens.map((i, idx) => ({
                materialCodigo: i.materialCodigo,
                quantidade: num(`q${idx}`),
                precoUnitarioCentavos: Math.round(num(`p${idx}`) * 100),
              })),
            },
          }),
        }),
      "Conferência gravada.",
    );
  };
  const salvarTolerancia = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void acao.executar(
      () =>
        fetchPainel("/api/construtora/conferencias-3vias/tolerancia", {
          method: "PUT",
          body: JSON.stringify({
            quantidadePercentual: Number(String(f.get("tq") ?? "0").replace(",", ".")),
            precoPercentual: Number(String(f.get("tp") ?? "0").replace(",", ".")),
          }),
        }),
      "Tolerância gravada.",
    );
  };

  return (
    <div className="ci-card">
      <h3 style={{ marginTop: 0 }}>Conferência 3 vias · pedido × recebimento × nota fiscal</h3>
      <p className="grupo-ajuda">
        O recebimento vem do almoxarifado da obra (ligado ao pedido). Informe a nota como veio; a divergência é
        calculada por item com a tolerância da empresa e a conferência fica gravada com resumo SHA-256.
      </p>

      {tolerancia.dados && (
        <form className="grupo-form" onSubmit={salvarTolerancia} key={JSON.stringify(tolerancia.dados)}>
          <label>
            Tolerância de quantidade (%)
            <input name="tq" inputMode="decimal" defaultValue={tolerancia.dados.quantidadePercentual} />
          </label>
          <label>
            Tolerância de preço (%)
            <input name="tp" inputMode="decimal" defaultValue={tolerancia.dados.precoPercentual} />
          </label>
          <div className="grupo-acoes">
            <button type="submit" className="plat-botao sec peq" disabled={acao.ocupado}>
              Gravar tolerância
            </button>
          </div>
        </form>
      )}

      {recebimentos.erro && <Erro mensagem={recebimentos.erro} tentar={recebimentos.recarregar} />}
      {recebimentos.dados && recebimentos.dados.length === 0 && (
        <p className="otica-vazio">
          Sem registro: nenhum recebimento ligado a pedido no almoxarifado. Registre a entrada na aba Almoxarifado da
          obra.
        </p>
      )}
      {recebimentos.dados && recebimentos.dados.length > 0 && (
        <label>
          Recebimento
          <select value={recebimentoId} onChange={(e) => setRecebimentoId(e.target.value)}>
            <option value="">Escolha…</option>
            {recebimentos.dados.map((r) => (
              <option key={r.id} value={r.id}>
                Recebimento nº {r.numero} · pedido {r.pedidoNumero} · {r.data}
              </option>
            ))}
          </select>
        </label>
      )}

      {preparo.erro && <Erro mensagem={preparo.erro} />}
      {preparo.dados?.pedido && (
        <form className="grupo-form" onSubmit={conferir} key={recebimentoId}>
          <label>
            Número da nota
            <input name="numero" required maxLength={60} defaultValue={preparo.dados.recebimento.notaFiscal ?? ""} />
          </label>
          <label>
            Chave de acesso (44 dígitos, opcional)
            <input name="chave" inputMode="numeric" maxLength={54} />
          </label>
          <div className="inteiro otica-tabela-rolagem">
            <table className="otica-tabela">
              <thead>
                <tr>
                  <th>Material</th>
                  <th className="num">Pedido</th>
                  <th className="num">Recebido</th>
                  <th>Qtd. na nota</th>
                  <th>Preço unit. na nota (R$)</th>
                </tr>
              </thead>
              <tbody>
                {preparo.dados.pedido.itens.map((i, idx) => (
                  <tr key={i.materialCodigo}>
                    <td>
                      <strong>{i.materialCodigo}</strong> · {i.descricao}
                    </td>
                    <td className="num">
                      {i.quantidade} {i.unidade} · {reais(i.precoUnitarioCentavos)}
                    </td>
                    <td className="num">
                      {preparo.dados?.recebimento.itens
                        .filter((r) => r.materialCodigo.toUpperCase() === i.materialCodigo.toUpperCase())
                        .reduce((t, r) => t + r.quantidade, 0)}
                    </td>
                    <td>
                      <input
                        name={`q${idx}`}
                        required
                        inputMode="decimal"
                        aria-label={`Quantidade na nota de ${i.materialCodigo}`}
                      />
                    </td>
                    <td>
                      <input
                        name={`p${idx}`}
                        required
                        inputMode="decimal"
                        aria-label={`Preço na nota de ${i.materialCodigo}`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="inteiro grupo-acoes">
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Conferir e gravar
            </button>
          </div>
        </form>
      )}
      {acao.aviso && (
        <p role={acao.aviso.ok ? "status" : "alert"} className={acao.aviso.ok ? "otica-ok" : "grupo-erro"}>
          {acao.aviso.texto}
        </p>
      )}

      <h4>Conferências gravadas</h4>
      {conferencias.erro && <Erro mensagem={conferencias.erro} tentar={conferencias.recarregar} />}
      {conferencias.dados && conferencias.dados.length === 0 && <p className="otica-vazio">Sem registro.</p>}
      {conferencias.dados?.map((c) => (
        <details key={c.id} className="grupo-cartao">
          <summary>
            {quando(c.em)} · pedido {c.pedidoNumero} · recebimento nº {c.recebimentoNumero} · NF {c.notaFiscal.numero} ·{" "}
            <strong style={{ color: c.situacao === "conforme" ? "#166534" : "#b91c1c" }}>
              {c.situacao === "conforme" ? "conforme" : `${c.totalDivergencias} divergência(s)`}
            </strong>
          </summary>
          <ul>
            {c.itens.map((i) => (
              <li key={i.materialCodigo}>
                <strong>{i.materialCodigo}</strong>: pedido {i.quantidadePedido}, recebido {i.quantidadeRecebida}, nota{" "}
                {i.quantidadeNota}
                {i.divergencias.length > 0 && (
                  <ul>
                    {i.divergencias.map((d) => (
                      <li key={d.tipo}>{d.mensagem}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <p className="grupo-ajuda">
            Tolerância: quantidade {c.tolerancia.quantidadePercentual}% · preço {c.tolerancia.precoPercentual}%. SHA-256{" "}
            <code>{c.hashSha256.slice(0, 16)}…</code>. {textoCarimbo(c.carimbo)}
          </p>
        </details>
      ))}
    </div>
  );
}
