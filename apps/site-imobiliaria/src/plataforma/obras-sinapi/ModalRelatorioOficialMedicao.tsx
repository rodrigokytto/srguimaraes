import { useMemo, useState } from "react";
import { obterItensEap10Niveis } from "./geradorEap10Niveis";
import type { MedicaoCanteiro, ObraConstrucao } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  medicaoSelecionada?: MedicaoCanteiro | null;
  onFechar: () => void;
  onAbrirWhatsapp?: () => void;
}

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export default function ModalRelatorioOficialMedicao({ obra, medicaoSelecionada, onFechar, onAbrirWhatsapp }: Props) {
  const [nivelVisao, setNivelVisao] = useState(3);
  const itens = useMemo(() => obterItensEap10Niveis(obra), [obra]);
  const medicao = medicaoSelecionada?.obraId === obra.id ? medicaoSelecionada : null;

  return (
    <dialog open aria-labelledby="titulo-relatorio-medicao" className="relatorio-medicao">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .relatorio-medicao, .relatorio-medicao * { visibility: visible; }
          .relatorio-medicao { position: absolute; inset: 0; overflow: visible; width: auto; border: 0; }
          .relatorio-medicao .no-print { display: none; }
        }
      `}</style>
      <h2 id="titulo-relatorio-medicao">Relatório de medição da obra</h2>
      <p>{obra.nome}</p>
      {obra.localizacao && <p>{obra.localizacao}</p>}
      {obra.artNumero && <p>ART registrada na obra: {obra.artNumero}</p>}
      {medicao ? (
        <dl>
          <dt>Boletim</dt>
          <dd>{medicao.numeroBoletim}</dd>
          <dt>Data da medição</dt>
          <dd>{medicao.dataMedicao}</dd>
          <dt>Fiscal</dt>
          <dd>{medicao.engenheiroFiscal}</dd>
          <dt>Valor bruto registrado</dt>
          <dd>{moeda.format(medicao.valorBrutoMedicao)}</dd>
          <dt>Retenções registradas</dt>
          <dd>{moeda.format(medicao.retencaoGarantiaValor + medicao.retencaoInssValor + medicao.retencaoIssValor)}</dd>
          <dt>Valor líquido registrado</dt>
          <dd>{moeda.format(medicao.valorLiquidoLiberado)}</dd>
        </dl>
      ) : (
        <p>Visão consolidada da EAP. Selecione uma medição para consultar os valores registrados no boletim.</p>
      )}
      <label className="no-print">
        Nível da EAP
        <select value={nivelVisao} onChange={(evento) => setNivelVisao(Number(evento.target.value))}>
          <option value={1}>Macro</option>
          <option value={2}>Subetapas</option>
          <option value={3}>Serviços</option>
          <option value={10}>Todos os níveis</option>
        </select>
      </label>
      <table>
        <thead>
          <tr>
            <th>Código</th>
            <th>Item</th>
            <th>Quantidade</th>
            <th>Preço unitário</th>
            <th>Valor total</th>
            <th>Avanço</th>
          </tr>
        </thead>
        <tbody>
          {itens
            .filter((item) => item.nivel <= nivelVisao)
            .map((item) => {
              const total = item.subtotal ?? item.precoTotal;
              return (
                <tr key={item.id}>
                  <td>{item.codigo}</td>
                  <td>{item.titulo}</td>
                  <td>{item.quantidade?.toLocaleString("pt-BR") ?? "—"}</td>
                  <td>{item.precoUnitario == null ? "—" : moeda.format(item.precoUnitario)}</td>
                  <td>{total == null ? "—" : moeda.format(total)}</td>
                  <td>{item.avancoPct}%</td>
                </tr>
              );
            })}
        </tbody>
      </table>
      <footer className="no-print">
        <button type="button" onClick={onFechar}>
          Fechar
        </button>
        <button type="button" onClick={() => window.print()}>
          Imprimir ou salvar PDF
        </button>
        {onAbrirWhatsapp && (
          <button type="button" onClick={onAbrirWhatsapp}>
            Preparar mensagem no WhatsApp
          </button>
        )}
      </footer>
    </dialog>
  );
}
