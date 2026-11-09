import type { credito } from "@plataforma/api/catalogo";
import { useState } from "react";
import { mensagemErroPortal, requisicao } from "../portal/api";

type Resumo = {
  moduloCreditoAtivo: boolean;
  bancos: Pick<ReturnType<typeof credito.situacaoBancos>[number], "codigo" | "nome" | "conectado">[];
};
export function ConexoesCredito() {
  const [dados, setDados] = useState<Resumo | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  async function conferir() {
    setOcupado(true);
    setErro("");
    setDados(null);
    try {
      setDados(await requisicao<Resumo>("/credito/conexoes", undefined, true));
    } catch (e) {
      setErro(mensagemErroPortal(e));
    } finally {
      setOcupado(false);
    }
  }
  const disponiveis = dados?.bancos.filter((b) => b.conectado).length ?? 0;
  return (
    <section className="credito-inteligencia" aria-label="Conexões e automação de crédito">
      <span className="portal-sobrancelha">Integrações financeiras</span>
      <h2>Conexões e automação de crédito</h2>
      <p>
        Confira os canais disponíveis antes de encaminhar uma operação. Referência pública, simulação interna e proposta
        recebida pelo banco são etapas diferentes.
      </p>
      <button type="button" className="portal-botao secundario" disabled={ocupado} onClick={conferir}>
        {ocupado ? "Conferindo…" : "Conferir conexões de crédito"}
      </button>
      {erro && <p role="alert">{erro}</p>}
      {dados && (
        <div aria-live="polite">
          <p>
            <strong>
              {disponiveis} de {dados.bancos.length} conectores disponíveis para envio.
            </strong>{" "}
            A situação vem da configuração real; uma referência de credencial sozinha não implementa o conector.
          </p>
          {!dados.moduloCreditoAtivo && (
            <p>Envio integrado indisponível. O módulo nativo de Crédito está desativado.</p>
          )}
          <div className="credito-tabela">
            <table>
              <caption>Instituições e canais de crédito</caption>
              <thead>
                <tr>
                  <th scope="col">Instituição</th>
                  <th scope="col">Envio integrado</th>
                  <th scope="col">Situação</th>
                </tr>
              </thead>
              <tbody>
                {dados.bancos.map((b) => (
                  <tr key={b.codigo}>
                    <th scope="row">{b.nome}</th>
                    <td>{b.conectado ? "Disponível no adaptador" : "Bloqueado"}</td>
                    <td>
                      {b.conectado
                        ? "Confira o produto e a autorização antes de enviar."
                        : "Envio indisponível pela mesa."}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Disponibilidade do adaptador não significa aprovação de um cliente ou contratação. Cada envio exige dossiê
            elegível, autorização e os controles do produto.
          </p>
        </div>
      )}
      <details>
        <summary>Celcoin e FitBank/EasyCrédito: o que falta para ativar</summary>
        <p>
          A documentação pública permite desenvolver as APIs; ainda não há conector de concessão homologado destes
          parceiros nesta plataforma. Para operação real, são necessários acesso contratado, produtos habilitados,
          credenciais no cofre e validação do ciclo de simulação, proposta, documentos, retorno e assinatura.
        </p>
        <ul>
          <li>
            <a href="https://developers.celcoin.com.br/reference/visao-geral-1" target="_blank" rel="noreferrer">
              Celcoin · documentação de crédito
            </a>
          </li>
          <li>
            <a href="https://dev.fitbank.com.br/docs/marketplace-inicio-rapido" target="_blank" rel="noreferrer">
              FitBank/EasyCrédito · marketplace de crédito
            </a>
          </li>
        </ul>
      </details>
      <details>
        <summary>Fluxo esperado da operação automática</summary>
        <ol>
          <li>Consentimentos específicos e conferência do cadastro.</li>
          <li>Documentos privados recebidos, verificados e revisados.</li>
          <li>Simulação e condições individuais pelo canal contratado.</li>
          <li>Autorização de encaminhamento, controle de versão e envio sem duplicidade.</li>
          <li>Protocolo, pendências e decisão recebidos da instituição.</li>
          <li>Comparação de propostas com CET, seguros, indexador, prazo e validade.</li>
          <li>Assinatura pelo titular e liberação confirmada externamente.</li>
        </ol>
        <p>
          A IA organiza e explica as evidências; a aprovação bancária vem da instituição. Open Finance exige
          consentimento e acesso por instituição participante. Asaas e Mercado Pago são conectores de recebimento, não
          de concessão de empréstimos.
        </p>
      </details>
    </section>
  );
}
