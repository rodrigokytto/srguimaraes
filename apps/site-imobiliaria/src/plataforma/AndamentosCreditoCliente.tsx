import { useState } from "react";
import { api, mensagemErro } from "../lib/api";

type Dados = Awaited<ReturnType<typeof api.crm.andamentosCredito.query>>;
const orientacao = {
  documentacao: "Orientar o envio e a conferência da documentação no canal privado.",
  revisao: "Acompanhar a conferência com a equipe responsável.",
  acompanhamento: "Combinar os próximos passos com a equipe responsável.",
  encerrado: "Processo encerrado. Consultar a equipe antes de uma nova solicitação.",
};
export function AndamentosCreditoCliente({ pessoa, empresa, nome }: { pessoa: string; empresa: string; nome: string }) {
  const [dados, setDados] = useState<Dados | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  return (
    <section className="grupo-cartao" aria-label={`Crédito no CRM · ${nome}`}>
      <h3>Crédito no atendimento · {nome}</h3>
      <p>Contexto do CRM para orientar o atendimento. Documentos, renda e pareceres permanecem no processo privado.</p>
      <button
        type="button"
        className="plat-botao sec peq"
        disabled={ocupado}
        onClick={async () => {
          setOcupado(true);
          setErro("");
          try {
            setDados(await api.crm.andamentosCredito.query({ pessoaId: pessoa, empresaId: empresa }));
          } catch (e) {
            setDados(null);
            setErro(mensagemErro(e));
          } finally {
            setOcupado(false);
          }
        }}
      >
        {ocupado ? "Consultando…" : "Consultar andamento no CRM"}
      </button>
      {erro && <p role="alert">{erro}</p>}
      {dados && (
        <div role="status">
          {dados.length === 0 ? (
            <p>Nenhum andamento sincronizado para este cadastro e empresa.</p>
          ) : (
            <ul>
              {dados.map((d) => (
                <li key={d.dossieId}>
                  Processo {d.dossieId.slice(0, 8)} · versão {d.versao} ·{" "}
                  {new Date(d.ocorridoEm).toLocaleString("pt-BR")}: {orientacao[d.etapa]}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
