import { type FormEvent, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { reais } from "./credito-comum";
export default function VincularEntradaCredito({ selecionar }: { selecionar: (id: string) => void }) {
  const p = new URLSearchParams(window.location.search),
    entrada = p.get("entrada"),
    empresa = p.get("empresa");
  const r = useCarregar(
    () => (empresa ? api.credito.portal.entradas.query({ empresaId: empresa }) : Promise.resolve([])),
    [empresa],
  );
  const [aviso, setAviso] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const d = r.dados?.find((d) => d.id === entrada);
  if (!entrada || !empresa) return null;
  const salvar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!d) return;
    const f = new FormData(e.currentTarget);
    setOcupado(true);
    try {
      const v = await api.credito.portal.vincular.mutate({
        empresaId: empresa,
        entradaId: d.id,
        versaoOrigem: d.versao,
        pessoaId: String(f.get("pessoa")),
        operacao: d.produto === "construcao" ? "venda_planta" : "financiamento_imobiliario",
        prazoMeses: Number(f.get("prazo")),
        taxaAnualPercent: Number(String(f.get("taxa")).replace(",", ".")),
        sistema: String(f.get("sistema")) as "SAC" | "PRICE",
        confirmado: true,
      });
      setAviso("Dossiê vinculado. Documentos, consentimentos e decisão continuam sujeitos à revisão.");
      selecionar(v.dossieId);
    } catch (e) {
      setAviso(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <section className="grupo-cartao" aria-label="Vincular proposta à análise">
      <h2>Vincular titular e abrir análise</h2>
      {r.erro ? (
        <p role="alert">{r.erro}</p>
      ) : !d ? (
        <p>Entrada indisponível ou ainda não sincronizada.</p>
      ) : (
        <>
          <p>
            {d.produto.replaceAll("_", " ")} · {reais(d.valorBemCentavos)}. Renda informada: {reais(d.rendaCentavos)}.
            Dados de origem não serão alterados.
          </p>
          <form className="grupo-form" onSubmit={salvar}>
            <label>
              ID do titular no Cliente 360
              <input name="pessoa" required pattern="[a-fA-F0-9-]{36}" />
            </label>
            <label>
              Prazo em meses
              <input type="number" name="prazo" min="1" max="420" required />
            </label>
            <label>
              Taxa efetiva anual (%)
              <input name="taxa" inputMode="decimal" required />
            </label>
            <label>
              Sistema
              <select name="sistema">
                <option>SAC</option>
                <option>PRICE</option>
              </select>
            </label>
            <label className="inteiro">
              <input type="checkbox" required />
              Confirmo o titular, a operação e as condições para abrir a análise, sem aprovar crédito.
            </label>
            <button type="submit" className="plat-botao" disabled={ocupado}>
              {ocupado ? "Vinculando…" : "Confirmar vínculo e abrir análise"}
            </button>
          </form>
        </>
      )}
      <p role="status">{aviso}</p>
    </section>
  );
}
