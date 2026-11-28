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
