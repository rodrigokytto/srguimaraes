import type { AnaliseEmprestimo, DossieCredito, ReferenciaCreditoPessoal } from "@plataforma/api/catalogo";
import { useRef, useState } from "react";
import { centavos, moeda, requisicao } from "../portal/api";
import { type Campo, Formulario } from "../portal/comum";

const numero = (nome: string, rotulo: string, valor: string, max = 10000000000): Campo => ({
  nome,
  rotulo,
  valor,
  tipo: rotulo.includes("(%)") ? "decimal" : "number",
  min: 0,
  max,
  passo: "0.01",
});
const campos: Campo[] = [
  {
    nome: "modalidade",
    rotulo: "Modalidade do empréstimo",
    tipo: "select",
    valor: "emprestimo_pessoal",
    opcoes: [
      { valor: "emprestimo_pessoal", rotulo: "Empréstimo pessoal" },
      { valor: "capital_giro", rotulo: "Capital de giro" },
      { valor: "consignado", rotulo: "Consignado" },
    ],
  },
  numero("solicitado", "Valor líquido solicitado (R$)", "12000"),
  {
    ...numero("custos", "Custos financiados, IOF e seguros (R$)", "0"),
    ajuda: "Informe os custos fornecidos pela instituição. Zero significa que nenhum custo foi incluído.",
  },
  numero("taxaMensal", "Juros mensais do empréstimo (%)", "2", 20),
  { nome: "prazo", rotulo: "Número de parcelas do empréstimo", tipo: "number", min: 1, max: 600, valor: "12" },
  numero("renda", "Capacidade mensal comprovável (R$)", "5000"),
  numero("compromissos", "Obrigações mensais existentes (R$)", "500"),
  { ...numero("limite", "Premissa interna para empréstimo (%)", "30", 100), min: 1 },
];
type Resposta = AnaliseEmprestimo & { dossie?: { versao: number } };
export default function EmprestimosCredito({ dossie }: { dossie?: DossieCredito }) {
  const geracao = useRef(0);
  const [resultado, setResultado] = useState<Resposta | null>(null);
  const [referencia, setReferencia] = useState<ReferenciaCreditoPessoal | null>(null),
    [erroReferencia, setErroReferencia] = useState(""),
    [buscandoReferencia, setBuscandoReferencia] = useState(false);
  return (
    <section
      className="credito-inteligencia"
      aria-label={dossie ? "Empréstimo do dossiê" : "Empréstimos e capital de giro"}
      onChangeCapture={() => {
        geracao.current++;
        setResultado(null);
      }}
    >
      <header>
        <span className="portal-sobrancelha">Empréstimos · análise assistida</span>
        <h2>Compare o crédito antes de encaminhar</h2>
        <p>
          {dossie
            ? `Valores financeiros do dossiê v${dossie.versao}. Simule condições sem alterar o cadastro.`
            : "Valores iniciais fictícios e editáveis. Simule empréstimo pessoal, capital de giro e consignado sem criar uma operação."}
        </p>
      </header>
      <p>
        O cálculo não aprova crédito. IOF, seguros e tarifas devem ser informados; o CET e a margem consignável precisam
        ser confirmados pela instituição.
      </p>
      <Formulario
        campos={dossie ? campos.filter((c) => ["custos", "taxaMensal", "prazo"].includes(c.nome)) : campos}
        botao="Calcular empréstimo"
        limparAoEnviar={false}
        enviar={async (f) => {
          const atual = ++geracao.current;
          setResultado(null);
          const premissas = {
            custosFinanciadosCentavos: centavos(f.get("custos")),
            taxaMensal: Number(f.get("taxaMensal")),
            prazoMeses: Number(f.get("prazo")),
          };
          const r = await requisicao<Resposta>(
            dossie ? `/credito/${dossie.id}/emprestimos/analisar` : "/credito/emprestimos/analisar",
            dossie
              ? premissas
              : {
                  ...premissas,
                  modalidade: f.get("modalidade"),
                  solicitadoCentavos: centavos(f.get("solicitado")),
                  rendaCentavos: centavos(f.get("renda")),
                  compromissosCentavos: centavos(f.get("compromissos")),
                  limiteComprometimento: Number(f.get("limite")),
                },
            true,
          );
          if (dossie && r.dossie?.versao !== dossie.versao)
            throw new Error("O dossiê mudou durante a análise. Recarregue a mesa.");
          if (atual === geracao.current) setResultado(r);
        }}
      />
      {resultado && (
        <div className="credito-analise-resultado" aria-live="polite">
          <h3>Empréstimo calculado</h3>
          <dl>
            <dt>Principal com custos financiados</dt>
            <dd>{moeda(resultado.principalCentavos)}</dd>
            <dt>Parcela mensal estimada</dt>
            <dd>{moeda(resultado.parcelaCentavos)}</dd>
            <dt>Total estimado das parcelas</dt>
            <dd>{moeda(resultado.totalParcelasCentavos)}</dd>
            <dt>Custo acima do valor líquido</dt>
            <dd>{moeda(resultado.custoAcimaDoLiquidoCentavos)}</dd>
            <dt>Taxa anual equivalente, sem outros custos</dt>
            <dd>{resultado.taxaAnualEquivalente.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%</dd>
            <dt>Folga na premissa mensal</dt>
            <dd>{moeda(resultado.folgaCentavos)}</dd>
          </dl>
          <p>
            {resultado.folgaCentavos >= 0
              ? "A parcela cabe na premissa matemática; aguarda conferência e condições da instituição."
              : `A parcela excede a premissa. A renda necessária seria de ${moeda(resultado.rendaNecessariaCentavos)}; reveja valor, prazo e orçamento.`}
          </p>
          <section className="credito-tabela" aria-label="Cenários do empréstimo">
            <table>
              <thead>
                <tr>
                  <th>Cenário</th>
                  <th>Parcela estimada</th>
                  <th>Folga mensal</th>
                </tr>
              </thead>
              <tbody>
                {resultado.cenarios.map((c) => (
                  <tr key={c.nome}>
                    <th scope="row">{c.nome}</th>
                    <td>{moeda(c.parcelaCentavos)}</td>
                    <td>{moeda(c.folgaCentavos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <ul>
            {resultado.avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      )}
      <section className="portal-cartao" aria-label="Referência financeira oficial">
        <h3>Referência de mercado para empréstimo pessoal</h3>
        <p>
          Compare apenas taxas da mesma modalidade e período. A média do Banco Central não é uma proposta individual.
          Ela não será aplicada a imobiliário, garantia de imóvel, consignado ou capital de giro.
        </p>
        <button
          type="button"
          className="portal-botao"
          disabled={buscandoReferencia}
          onClick={async () => {
            setBuscandoReferencia(true);
            setErroReferencia("");
            setReferencia(null);
            try {
              setReferencia(
                await requisicao<ReferenciaCreditoPessoal>("/credito/referencias/pessoal", undefined, true),
              );
            } catch (e) {
              setErroReferencia(e instanceof Error ? e.message : "Referência indisponível.");
            } finally {
              setBuscandoReferencia(false);
            }
          }}
        >
          {buscandoReferencia ? "Consultando fonte oficial…" : "Consultar referência do Banco Central"}
        </button>
        {erroReferencia && <p role="alert">{erroReferencia}</p>}
        {referencia && (
          <div aria-live="polite">
            <p>
              <strong>
                {referencia.taxaMensal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                ao mês
              </strong>{" "}
              · referência {referencia.periodo.split("-").reverse().join("/")} · consulta em{" "}
              {new Date(referencia.consultadaEm).toLocaleString("pt-BR")}
            </p>
            <p>{referencia.descricao}</p>
            <a href={referencia.fonte} target="_blank" rel="noreferrer">
              Fonte oficial: Banco Central, série {referencia.serie}
            </a>
            {resultado?.modalidade === "emprestimo_pessoal" && (
              <p>
                Diferença da taxa mensal informada para a média:{" "}
                {(
                  Math.expm1(Math.log1p(resultado.taxaAnualEquivalente / 100) / 12) * 100 -
                  referencia.taxaMensal
                ).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
                pontos percentuais ao mês. Compare também o CET, seguros, tarifas e as condições do contrato; esta
                diferença não determina a melhor oferta.
              </p>
            )}
          </div>
        )}
      </section>
      <details>
        <summary>Conexões de crédito e o que falta para ativar</summary>
        <p>
          Celcoin e FitBank foram pesquisados para originação de crédito. Ainda não há conector de concessão homologado
          nesta plataforma. Não existe envio automático nem aprovação bancária ativa.
        </p>
        <p>
          Para ativar: convênio do titular, produtos contratados, credenciais no cofre, certificados quando exigidos e
          homologação da simulação, proposta, retorno e assinatura.
        </p>
        <p>
          Asaas: emissão e consulta de cobranças. Mercado Pago: consulta e conciliação de pagamentos vinculados. Esses
          conectores de recebimento não concedem empréstimos.
        </p>
      </details>
    </section>
  );
}
