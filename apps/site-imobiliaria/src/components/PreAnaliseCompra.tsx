import { useId, useState } from "react";
import { api, type Entradas, mensagemErro, type Saidas, SITE } from "../lib/api";
import { reais } from "../lib/formato";
import { useSite } from "../lib/marca";
import { formatarReais, lerReais } from "../portal/moeda";
import { FormularioPedido } from "./FormularioPedido";
import "./pre-analise-compra.css";

type Dados = Entradas["publico"]["preAnalisarCompra"]["dados"];
type Resultado = Saidas["publico"]["preAnalisarCompra"];
export function PreAnaliseCompra({
  imovel,
  codigo,
  valor,
  financiamentoInformado,
}: {
  imovel: string;
  codigo: string;
  valor: number;
  financiamentoInformado?: boolean;
}) {
  const id = useId();
  const { financiamento } = useSite();
  const [entrada, setEntrada] = useState(
    formatarReais(Math.round(valor * Math.max(20, financiamento.entradaMinimaPct))),
  );
  const [renda, setRenda] = useState("");
  const [compromissos, setCompromissos] = useState("R$ 0,00");
  const [prazo, setPrazo] = useState(Math.min(360, financiamento.prazoMaximoMeses));
  const [taxa, setTaxa] = useState(String(financiamento.taxaReferenciaAnual).replace(".", ","));
  const [capacidade, setCapacidade] = useState(false);
  const [analise, setAnalise] = useState<{ resultado: Resultado; dados: Dados } | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  function editar(acao: () => void) {
    acao();
    setAnalise(null);
    setErro("");
  }
  async function analisar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setAnalise(null);
    setOcupado(true);
    try {
      const dados: Dados = {
        entrada: lerReais(entrada) / 100,
        rendaMensal: lerReais(renda) / 100,
        compromissosMensais: lerReais(compromissos) / 100,
        prazoMeses: prazo,
        taxaAnual: Number(taxa.replace(",", ".")),
        sistema: "sac",
        capacidadeCivilDeclarada: capacidade,
      };
      const resultado = await api.imobiliaria.publico.preAnalisarCompra.mutate({ site: SITE, imovel, dados });
      setAnalise({ resultado, dados });
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  const monetario = (nome: string, rotulo: string, v: string, alterar: (v: string) => void) => (
    <div className="campo">
      <label htmlFor={`${id}-${nome}`}>{rotulo} (R$)</label>
      <input
        id={`${id}-${nome}`}
        inputMode="decimal"
        required
        value={v}
        disabled={ocupado}
        placeholder="R$ 0,00"
        onChange={(e) => editar(() => alterar(e.target.value))}
        onBlur={() => {
          try {
            alterar(formatarReais(lerReais(v)));
          } catch {}
        }}
      />
    </div>
  );
  return (
    <section className="pre-analise-compra" id="credito-imovel" aria-labelledby={`${id}-titulo`}>
      <span className="pre-analise-etapa">Seu próximo passo para comprar</span>
      <h2 id={`${id}-titulo`}>Gostou deste imóvel? Veja como começar seu financiamento</h2>
      <p>
        Imóvel {codigo} · <strong>{reais(valor)}</strong>. Faça a pré-análise e cadastre seu interesse para a equipe
        orientar a documentação e as cotações.
      </p>
      {!financiamentoInformado && (
        <p className="nota">
          A aceitação de financiamento deste imóvel ainda precisa ser confirmada pela equipe. A triagem avalia somente o
          cenário informado, sem garantir a elegibilidade do imóvel.
        </p>
      )}
      <ol className="pre-analise-passos">
        <li>Confira seu cenário</li>
        <li>Cadastre seu interesse</li>
        <li>Confirme seu acesso e documentos com a equipe</li>
        <li>Acompanhe a análise de cada banco</li>
      </ol>
      <form onSubmit={analisar} className="formulario">
        {monetario("entrada", "Entrada disponível", entrada, setEntrada)}
        {monetario("renda", "Renda mensal bruta dos proponentes", renda, setRenda)}
        {monetario("compromissos", "Parcelas e compromissos mensais existentes", compromissos, setCompromissos)}
        <div className="campos-dupla">
          <div className="campo">
            <label htmlFor={`${id}-prazo`}>Prazo (meses)</label>
            <input
              id={`${id}-prazo`}
              type="number"
              min={12}
              max={420}
              required
              value={prazo}
              disabled={ocupado}
              onChange={(e) => editar(() => setPrazo(Number(e.target.value)))}
            />
          </div>
          <div className="campo">
            <label htmlFor={`${id}-taxa`}>Taxa efetiva anual do cenário (%)</label>
            <input
              id={`${id}-taxa`}
              inputMode="decimal"
              required
              value={taxa}
              disabled={ocupado}
              onChange={(e) => editar(() => setTaxa(e.target.value))}
            />
          </div>
        </div>
        <p className="nota">
          Simulação SAC. A taxa inicial é uma premissa editável da imobiliária, sujeita a confirmação. A triagem usa 30%
          da renda, desconta compromissos e considera a entrada e o prazo internos; cada instituição aplica sua
          política.
        </p>
        <label className="marcar">
          <input
            type="checkbox"
            checked={capacidade}
            disabled={ocupado}
            onChange={(e) => editar(() => setCapacidade(e.target.checked))}
          />
          <span>Declaro ter capacidade civil para contratar, sujeita à comprovação documental.</span>
        </label>
        <button className="botao botao-largo" disabled={ocupado} type="submit">
          {ocupado ? "Conferindo cenário…" : "Verificar meu enquadramento"}
        </button>
      </form>
      {erro && <p role="alert">{erro}</p>}
      {analise && (
        <div className="pre-analise-resultado" role="status">
          <h3>
            {analise.resultado.situacao === "enquadramento_preliminar"
              ? "Seu cenário atende às premissas desta pré-análise"
              : "Seu cenário precisa de ajustes"}
          </h3>
          <p>{analise.resultado.aviso}</p>
          <dl>
            <div>
              <dt>Primeira parcela estimada</dt>
              <dd>{reais(analise.resultado.simulacao.primeiraParcela)}</dd>
            </div>
            <div>
              <dt>Parcela disponível na triagem</dt>
              <dd>{reais(analise.resultado.parcelaDisponivel)}</dd>
            </div>
            <div>
              <dt>Renda necessária neste cenário</dt>
              <dd>{reais(analise.resultado.rendaNecessaria)}</dd>
            </div>
          </dl>
          <ul>
            {analise.resultado.criterios.map((c) => (
              <li key={c.chave}>
                <strong>{c.atendido ? "Atendido" : "Revisar"}:</strong> {c.descricao}
              </li>
            ))}
          </ul>
          <h3>Cadastre seu interesse neste imóvel</h3>
          <p>
            Seu pedido terá um protocolo e será vinculado ao imóvel. A equipe confirmará sua identidade e orientará o
            acesso individual. Não envie documentos pessoais pelo campo de mensagem ou pelo WhatsApp.
          </p>
          <FormularioPedido
            tipo="simulacao"
            imovel={imovel}
            imovelCodigo={codigo}
            pedirMensagem={false}
            rotuloEnvio="Cadastrar interesse e solicitar análise"
            extra={() => ({ preAnalise: analise.dados })}
          />
          <details>
            <summary>O que falta para uma aprovação bancária?</summary>
            <ul>
              {analise.resultado.pendencias.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <p>
              O cadastro não envia propostas aos bancos. Compartilhamento exige autorização específica, documentos
              conferidos e canal de encaminhamento habilitado.
            </p>
          </details>
        </div>
      )}
    </section>
  );
}
