import type { AnaliseCredito, DossieCredito, PlanoDossie } from "@plataforma/api/catalogo";
import { useRef, useState } from "react";
import { centavos, moeda, requisicao } from "../portal/api";
import { type Campo, Formulario } from "../portal/comum";

type Resposta = AnaliseCredito & { dossie?: { versao: number; plano: PlanoDossie } };
const valor = (nome: string, rotulo: string, inicial: string): Campo => ({
  nome,
  rotulo,
  tipo: "number",
  min: 0,
  max: 10000000000,
  passo: "0.01",
  valor: inicial,
});
const percentual = (n: number | null) =>
  n === null ? "Sem renda neste cenário" : `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;

/** Análise por requisição explícita; não envia documentos ou dados a provedores de IA. */
export default function InteligenciaCredito({ dossie }: { dossie?: DossieCredito }) {
  const geracao = useRef(0);
  const [resultado, setResultado] = useState<Resposta | null>(null);
  const campos: Campo[] = [
    ...(!dossie
      ? [
          valor("valorBem", "Valor do bem para análise (R$)", "300000"),
          valor("entrada", "Entrada disponível para análise (R$)", "60000"),
          valor("renda", "Renda comprovável para análise (R$)", "10000"),
          valor("compromissos", "Compromissos para análise (R$)", "1000"),
          {
            nome: "limite",
            rotulo: "Premissa de comprometimento (%)",
            tipo: "decimal" as const,
            min: 1,
            max: 100,
            passo: "0.1",
            valor: "30",
          },
        ]
      : []),
    {
      nome: "taxa",
      rotulo: "Taxa efetiva anual para análise (%)",
      tipo: "decimal",
      min: 0,
      max: 40,
      passo: "0.01",
      valor: "10",
    },
    { nome: "prazo", rotulo: "Prazo para análise (meses)", tipo: "number", min: 12, max: 420, valor: "360" },
    valor("custos", "Custos iniciais estimados (R$)", "0"),
    {
      nome: "queda",
      rotulo: "Queda de renda a testar (%)",
      tipo: "decimal",
      min: 0,
      max: 80,
      passo: "0.1",
      valor: "20",
    },
    {
      nome: "aumento",
      rotulo: "Aumento da taxa a testar (pontos anuais)",
      tipo: "decimal",
      min: 0,
      max: 30,
      passo: "0.1",
      valor: "2",
    },
  ];
  return (
    <section
      className="credito-inteligencia"
      aria-label={dossie ? "Inteligência do dossiê" : "Laboratório de viabilidade"}
      onChangeCapture={() => {
        geracao.current++;
        setResultado(null);
      }}
    >
      <header>
        <span className="portal-sobrancelha">Análise explicável · cenários e próximos passos</span>
        <h2>{dossie ? "O que falta para esta operação avançar?" : "O que precisa mudar para a operação caber?"}</h2>
        <p>
          {dossie
            ? `Dados do dossiê v${dossie.versao}. Compare hipóteses sem alterar o cadastro ou a decisão.`
            : "Faça uma pré-análise antes de criar o dossiê. Os valores iniciais são um exemplo editável, não dados de clientes."}
        </p>
      </header>
      <p>
        Estimativa sem seguros, correção ou tarifas recorrentes. O enquadramento final depende da instituição; a análise
        apoia a decisão humana.
      </p>
      <Formulario
        campos={campos}
        botao={dossie ? "Analisar este dossiê" : "Analisar viabilidade"}
        limparAoEnviar={false}
        enviar={async (f) => {
          const atual = ++geracao.current;
          setResultado(null);
          const premissas = {
            taxaAnual: Number(f.get("taxa")),
            prazoMeses: Number(f.get("prazo")),
            custosIniciaisCentavos: centavos(f.get("custos")),
            quedaRendaPercentual: Number(f.get("queda")),
            aumentoTaxaPontos: Number(f.get("aumento")),
          };
          const entrada = dossie
            ? premissas
            : {
                ...premissas,
                valorBemCentavos: centavos(f.get("valorBem")),
                entradaCentavos: centavos(f.get("entrada")),
                rendaCentavos: centavos(f.get("renda")),
                compromissosCentavos: centavos(f.get("compromissos")),
                limiteComprometimento: Number(f.get("limite")),
              };
          const resposta = await requisicao<Resposta>(
            dossie ? `/credito/${dossie.id}/analisar` : "/credito/analisar",
            entrada,
            true,
          );
          if (dossie && resposta.dossie?.versao !== dossie.versao)
            throw new Error("O dossiê mudou durante a análise. Recarregue a mesa antes de continuar.");
          if (atual === geracao.current) setResultado(resposta);
        }}
      />
      {resultado && (
        <div className="credito-analise-resultado" aria-live="polite">
          <h3>Análise calculada</h3>
          <p>
            Financiamento estimado {moeda(resultado.principalCentavos)} · {percentual(resultado.percentualFinanciado)}{" "}
            do bem · Desembolso inicial {moeda(resultado.desembolsoInicialCentavos)}
          </p>
          <p>
            Orçamento mensal para a parcela: <strong>{moeda(resultado.orcamentoParcelaCentavos)}</strong>, após
            compromissos e premissa de {resultado.premissas.limiteComprometimento}% da renda.
          </p>
          <div className="credito-alternativas">
            {resultado.alternativas.map((a) => (
              <article key={a.sistema} className="credito-alternativa">
                <h3>{a.sistema.toUpperCase()}</h3>
                <p className={a.cabeNaPremissa ? "credito-sinal-positivo" : "credito-sinal-atencao"}>
                  {a.cabeNaPremissa ? "Cabe na premissa informada" : "Precisa de ajuste na premissa"}
                </p>
                <dl>
                  <dt>Primeira parcela</dt>
                  <dd>{moeda(a.primeiraParcelaCentavos)}</dd>
                  <dt>Última parcela</dt>
                  <dd>{moeda(a.ultimaParcelaCentavos)}</dd>
                  <dt>Juros estimados no prazo</dt>
                  <dd>{moeda(a.totalJurosCentavos)}</dd>
                  <dt>Total estimado de parcelas</dt>
                  <dd>{moeda(a.totalParcelasCentavos)}</dd>
                  <dt>Comprometimento total</dt>
                  <dd>{percentual(a.comprometimentoPercentual)}</dd>
                  <dt>Folga na premissa mensal</dt>
                  <dd>{moeda(a.folgaCentavos)}</dd>
                </dl>
                <h4>Alternativas para conferir com o cliente</h4>
                <p>
                  {a.entradaAdicionalCentavos > 0
                    ? `Mantidas renda, taxa e prazo, seria necessária entrada adicional de ${moeda(a.entradaAdicionalCentavos)}.`
                    : "Nenhuma entrada adicional é necessária para esta premissa matemática."}
                </p>
                <p>
                  Outra alternativa: renda mensal comprovável de pelo menos{" "}
                  <strong>{moeda(a.rendaNecessariaCentavos)}</strong>, mantendo a entrada atual e os compromissos
                  informados.
                </p>
                {a.financiamentoMaximoCentavos === 0 && (
                  <p>
                    Os compromissos já esgotam a margem. A alternativa de entrada cobre todo o saldo, sem financiamento;
                    reveja o orçamento antes de encaminhar.
                  </p>
                )}
              </article>
            ))}
          </div>
          <h3>E se houver um imprevisto?</h3>
          <p>
            Testes separados, não previsão. Compare a folga mensal e a primeira parcela. Uma taxa diferente depende das
            condições reais da instituição.
          </p>
          <section className="credito-tabela" aria-label="Cenários de renda e juros">
            <table>
              <thead>
                <tr>
                  <th>Cenário</th>
                  <th>Renda mensal</th>
                  <th>SAC: parcela / folga</th>
                  <th>Price: parcela / folga</th>
                </tr>
              </thead>
              <tbody>
                {resultado.cenarios.map((c) => (
                  <tr key={c.codigo}>
                    <th scope="row">{c.nome}</th>
                    <td>{moeda(c.rendaCentavos)}</td>
                    {c.alternativas.map((a) => (
                      <td key={a.sistema}>
                        {moeda(a.primeiraParcelaCentavos)} / <strong>{moeda(a.folgaCentavos)}</strong>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          {resultado.dossie && (
            <section className="credito-plano" aria-label="Plano de ação do dossiê">
              <h3>Próximas ações explicadas</h3>
              <p>
                Documentos marcados como conferidos: {resultado.dossie.plano.prontidaoDocumental}%. Esse indicador não
                mede autenticidade nem chance de aprovação.
              </p>
              {resultado.dossie.plano.encerrado ? (
                <p>Dossiê encerrado. Esta análise não recomenda reabrir a operação.</p>
              ) : (
                <ol>
                  {resultado.dossie.plano.acoes.map((a) => (
                    <li key={a.codigo}>
                      <strong>{a.titulo}</strong>
                      <p>{a.motivo}</p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}
          <details>
            <summary>Premissas, limites e método</summary>
            <p>
              Taxa efetiva anual {resultado.premissas.taxaAnual}% · Prazo {resultado.premissas.prazoMeses} meses · Motor{" "}
              {resultado.versaoMotor}
              {resultado.dossie ? ` · Dossiê v${resultado.dossie.versao}` : " · Pré-análise livre sem gravação"}.
            </p>
            {resultado.limites.map((l) => (
              <p key={l}>{l}</p>
            ))}
            <p>
              SAC: amortização constante e juros sobre o saldo. Price: prestação constante à taxa efetiva mensal
              equivalente. A renda necessária soma compromissos e primeira parcela; a entrada adicional é calculada pela
              capacidade de pagamento, sem política bancária presumida.
            </p>
          </details>
        </div>
      )}
    </section>
  );
}
