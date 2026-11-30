/**
 * Análise de crédito do pretendente (item 34): consulta o birô da Consulta CPF com o consentimento registrado e
 * grava score, restrições e parecer por regra na proposta. Sem birô contratado, a tela mostra o 503 do servidor.
 */
import { useCallback, useEffect, useState } from "react";
import { chamar } from "../operacao/api";
import { centavos, dataHoraBr, numeroBr, useAviso } from "./comum";

interface Regra {
  regra: string;
  resultado: "ok" | "garantia" | "reprova" | "informativo";
  motivo: string;
}
interface Analise {
  id: string;
  propostaId: string;
  nome: string;
  cpfFinal: string;
  comprometimentoPct: number;
  valorAluguelCentavos: number;
  biro: {
    fornecedor: string;
    resultado: { score: number | null; pendencias: number; valorPendenciasCentavos: number };
  };
  decisao: "aprovado" | "aprovado_com_garantia" | "reprovado";
  regras: Regra[];
  consultadoEm: string;
  hashAuditoriaSha256: string;
}
const DECISAO: Record<Analise["decisao"], [string, string]> = {
  aprovado: ["Aprovado", "bom"],
  aprovado_com_garantia: ["Aprovado com garantia", "alerta"],
  reprovado: ["Reprovado", "ruim"],
};

export default function CreditoLocatario() {
  const { setAviso, caixa } = useAviso();
  const [status, setStatus] = useState<{ configurado: boolean; mensagem: string } | null>(null);
  const [f, setF] = useState({
    propostaId: "",
    nome: "",
    cpf: "",
    renda: "",
    aluguel: "",
    encargos: "",
    garantia: "seguro_fianca",
    canal: "presencial",
    consentiu: false,
  });
  const [analises, setAnalises] = useState<Analise[]>([]);

  useEffect(() => {
    chamar<{ configurado: boolean; mensagem: string }>("/api/credito/biros-status").then((r) =>
      r.ok ? setStatus(r.dados) : setAviso({ tipo: "erro", texto: r.erro }),
    );
  }, [setAviso]);
  const listar = useCallback(async (id: string) => {
    if (!id) return;
    const r = await chamar<{ analises: Analise[] }>(`/api/credito/propostas/${encodeURIComponent(id)}/analises`);
    if (r.ok) setAnalises(r.dados.analises);
  }, []);

  const analisar = async () => {
    const renda = numeroBr(f.renda);
    const aluguel = numeroBr(f.aluguel);
    if (!renda || !aluguel) return setAviso({ tipo: "erro", texto: "Informe renda e aluguel." });
    const r = await chamar<{ analise: Analise }>("/api/credito/analisar-locatario", {
      corpo: {
        propostaId: f.propostaId,
        nome: f.nome,
        cpf: f.cpf,
        rendaComprovadaCentavos: Math.round(renda * 100),
        valorAluguelCentavos: Math.round(aluguel * 100),
        valorEncargosCentavos: Math.round((numeroBr(f.encargos) ?? 0) * 100),
        garantiaEscolhida: f.garantia,
        ...(f.consentiu
          ? {
              consentimento: {
                aceite: true,
                finalidade: "analise_locaticia",
                registradoEm: new Date().toISOString(),
                canal: f.canal,
                versaoTexto: "v1",
              },
            }
          : {}),
      },
    });
    if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
    setAviso({ tipo: "ok", texto: "Análise gravada na proposta." });
    setF({ ...f, cpf: "" });
    listar(f.propostaId);
  };

  return (
    <section className="op-cartao">
      <h2>Análise de crédito do pretendente</h2>
      {status && (
        <div className={`op-aviso ${status.configurado ? "info" : "erro"}`}>
          {status.mensagem} Parecer por regras explícitas (comprometimento de renda, pendências, restrições e score).
        </div>
      )}
      {caixa}
      <div className="op-form">
        <label>
          Proposta (ID do pedido)
          <input
            value={f.propostaId}
            onChange={(e) => setF({ ...f, propostaId: e.target.value.trim() })}
            onBlur={() => listar(f.propostaId)}
          />
        </label>
        <label>
          Nome do pretendente
          <input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
        </label>
        <label>
          CPF (vai só ao birô; não é gravado)
          <input autoComplete="off" value={f.cpf} onChange={(e) => setF({ ...f, cpf: e.target.value })} />
        </label>
        <label>
          Renda comprovada (R$)
          <input value={f.renda} onChange={(e) => setF({ ...f, renda: e.target.value })} />
        </label>
        <label>
          Aluguel (R$)
          <input value={f.aluguel} onChange={(e) => setF({ ...f, aluguel: e.target.value })} />
        </label>
        <label>
          Encargos (R$)
          <input value={f.encargos} onChange={(e) => setF({ ...f, encargos: e.target.value })} />
        </label>
        <label>
          Garantia
          <select value={f.garantia} onChange={(e) => setF({ ...f, garantia: e.target.value })}>
            <option value="seguro_fianca">Seguro-fiança</option>
            <option value="caucao">Caução</option>
            <option value="fiador">Fiador</option>
            <option value="titulo_capitalizacao">Título de capitalização</option>
            <option value="credpago_fianca">Fiança de garantidora</option>
          </select>
        </label>
        <label>
          Canal do consentimento
          <select value={f.canal} onChange={(e) => setF({ ...f, canal: e.target.value })}>
            <option value="presencial">Presencial</option>
            <option value="link">Link</option>
            <option value="assinatura_eletronica">Assinatura eletrônica</option>
            <option value="documento_assinado">Documento assinado</option>
          </select>
        </label>
        <label className="op-inteiro">
          <span>
            <input
              type="checkbox"
              checked={f.consentiu}
              onChange={(e) => setF({ ...f, consentiu: e.target.checked })}
            />{" "}
            O pretendente autorizou a consulta ao birô para análise da locação (finalidade e retenção informadas).
          </span>
        </label>
      </div>
      <div className="op-acoes">
        <button
          type="button"
          className="op-botao"
          disabled={!f.propostaId || f.nome.trim().length < 3 || !f.cpf}
          onClick={analisar}
        >
          Consultar birô e gerar parecer
        </button>
      </div>
      {analises.map((a) => (
        <div key={a.id} className="op-cartao">
          <p>
            <span className={`op-selo ${DECISAO[a.decisao][1]}`}>{DECISAO[a.decisao][0]}</span> {a.nome} (CPF final{" "}
            {a.cpfFinal}) · {a.biro.fornecedor} · score {a.biro.resultado.score ?? "não informado"} · pendências{" "}
            {a.biro.resultado.pendencias} ({centavos(a.biro.resultado.valorPendenciasCentavos)}) · comprometimento{" "}
            {a.comprometimentoPct}% · {dataHoraBr(a.consultadoEm)}
          </p>
          <ul>
            {a.regras.map((r) => (
              <li key={r.regra}>
                <strong>{r.resultado}</strong>: {r.motivo}
              </li>
            ))}
          </ul>
          <small>SHA-256 da análise: {a.hashAuditoriaSha256}</small>
        </div>
      ))}
    </section>
  );
}
