import type { credito } from "@plataforma/api/catalogo";
import { useState } from "react";
import { mensagemErroPortal, requisicao } from "../portal/api";

const situacoes = {
  modulo_inativo: "Ative o módulo de Crédito para preparar o envio integrado.",
  homologacao_pendente: "Canal aguarda homologação e habilitação para a empresa.",
  disponivel: "Confira a modalidade, a elegibilidade do dossiê e a autorização antes de enviar.",
} as const;
const canaisOficiais = {
  imobiliario: [
    ["Caixa", "https://www.caixa.gov.br/voce/habitacao/financiamento-de-imoveis/Paginas/default.aspx"],
    ["Banco do Brasil", "https://www.bb.com.br/site/pra-voce/financiamentos/financiamento-imobiliario"],
    ["Sicredi", "https://www.sicredi.com.br/site/credito/para-voce/credito-imobiliario/"],
    ["Sicoob", "https://www.sicoob.com.br/web/sicoobcredisg/credito-voce/financiamento-imobiliario"],
    ["Itaú", "https://www.itau.com.br/emprestimos-financiamentos/credito-imobiliario"],
    [
      "Bradesco",
      "https://banco.bradesco/html/classic/produtos-servicos/emprestimo-e-financiamento/encontre-seu-credito/simuladores-imoveis.shtm",
    ],
  ],
  garantia: [
    ["Inter", "https://www.inter.co/pra-voce/emprestimos/home-equity/"],
    [
      "Caixa",
      "https://www.caixa.gov.br/voce/credito-financiamento/emprestimo/emprestimo-com-garantia-de-imovel/Paginas/default.aspx",
    ],
    [
      "Bradesco",
      "https://banco.bradesco/html/classic/produtos-servicos/emprestimo-e-financiamento/credito-pessoal/credimovel.shtm",
    ],
  ],
  pessoal: [
    ["Santander", "https://www.santander.com.br/creditos-e-financiamentos/para-voce/credito-pessoal"],
    ["Inter", "https://inter.co/emprestimos"],
  ],
} as const;
type ProdutoCanal = keyof typeof canaisOficiais;
const horario = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Cuiaba",
});
type Resumo = {
  moduloCreditoAtivo: boolean;
  consultadoEm?: string;
  bancos: (Pick<ReturnType<typeof credito.situacaoBancos>[number], "codigo" | "nome" | "conectado"> & {
    estado?: keyof typeof situacoes;
  })[];
};
export function ConexoesCredito({ abrirTaxas }: { abrirTaxas: () => void }) {
  const [produto, setProduto] = useState<ProdutoCanal>("imobiliario");
  const [dados, setDados] = useState<Resumo | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  async function conferir() {
    setOcupado(true);
    setErro("");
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
        Confira a disponibilidade de envio pela Mesa. A consulta mostra a situação operacional, sem testar o banco ou
        enviar dados do cliente.
      </p>
      <dl className="credito-canais">
        <div>
          <dt>Taxas de mercado</dt>
          <dd>Referências públicas para simular cenários.</dd>
        </div>
        <div>
          <dt>Registro manual</dt>
          <dd>Protocolos e retornos externos no dossiê.</dd>
        </div>
        <div>
          <dt>Envio integrado</dt>
          <dd>Canal de concessão com adaptador habilitado.</dd>
        </div>
      </dl>
      <section aria-labelledby="credito-canais-oficiais">
        <h3 id="credito-canais-oficiais">Consultas e canais oficiais</h3>
        <p>
          Abra a instituição em outra aba ou consulte as médias do Banco Central. A Mesa não transfere dados do dossiê
          ao abrir um canal.
        </p>
        <div className="credito-filtros">
          <label>
            Modalidade dos canais oficiais
            <select value={produto} onChange={(e) => setProduto(e.target.value as ProdutoCanal)}>
              <option value="imobiliario">Financiamento imobiliário</option>
              <option value="garantia">Crédito com garantia de imóvel</option>
              <option value="pessoal">Empréstimo pessoal</option>
            </select>
          </label>
        </div>
        <ul>
          {canaisOficiais[produto].map(([nome, url]) => (
            <li key={nome}>
              <a href={url} target="_blank" rel="noreferrer">
                {nome} · canal oficial
              </a>
            </li>
          ))}
        </ul>
        <button type="button" className="portal-botao secundario" onClick={abrirTaxas}>
          Abrir taxas do Banco Central
        </button>
      </section>
      <h3>Envio integrado de propostas</h3>
      <button type="button" className="portal-botao secundario" disabled={ocupado} onClick={conferir}>
        {ocupado ? "Conferindo…" : "Conferir conexões de crédito"}
      </button>
      {erro && <p role="alert">{erro}</p>}
      {dados && (
        <div aria-live="polite">
          <p>
            <strong>
              {disponiveis} de {dados.bancos.length} conectores disponíveis para envio.
            </strong>
            {dados.consultadoEm && (
              <>
                {" "}
                · Última consulta de disponibilidade:{" "}
                <time dateTime={dados.consultadoEm}>{horario.format(new Date(dados.consultadoEm))}</time> (Tangará da
                Serra).
              </>
            )}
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
                      {
                        situacoes[
                          b.estado ??
                            (b.conectado
                              ? "disponivel"
                              : dados.moduloCreditoAtivo
                                ? "homologacao_pendente"
                                : "modulo_inativo")
                        ]
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Cada envio exige dossiê elegível, autorização e os controles do produto. A instituição decide a concessão.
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
