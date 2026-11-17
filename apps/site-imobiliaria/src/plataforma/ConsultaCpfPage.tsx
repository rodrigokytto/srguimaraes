/**
 * Consulta para crédito: busca o CPF no Cliente 360 (pelo corpo da requisição, nunca na URL) e mostra os dossiês
 * de crédito em que a pessoa participa, com a ficha de crédito 360 (o que já foi consultado, por assunto).
 *
 * Não guarda nem mostra dados de pessoas no código da página: tudo vem do servidor, com login e permissão
 * (`pessoas.ler` para buscar, `credito.ler` para os dossiês). Consultas externas (Receita, PEP e sanções, histórico
 * de aluguel) só acontecem dentro de um dossiê, com consentimento da pessoa e registro na trilha.
 */
import { ShieldCheck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { dataHora, reais, Vazio } from "./credito-comum";
import FichaCredito360 from "./FichaCredito360";
import GrafoRelacionamento360 from "./GrafoRelacionamento360";
import "./grupo.css";
import "./analise-credito.css";

const OPERACAO: Record<string, string> = {
  financiamento_imobiliario: "Financiamento imobiliário",
  venda_planta: "Venda na planta",
  locacao_fiador: "Locação",
  crediario_otica: "Crediário da ótica",
};
const ETAPA: Record<string, string> = {
  documentos: "Documentos",
  analise: "Em análise",
  decisao: "Decisão",
  banco: "No banco",
  encerrado: "Encerrado",
};

function Dossies({ pessoaId }: { pessoaId: string }) {
  const lista = useCarregar(async () => api.credito.dossies.listar.query({ pessoaId }), [pessoaId]);
  if (lista.erro) return <Erro mensagem={lista.erro} tentar={lista.recarregar} />;
  if (!lista.dados) return <Carregando texto="Buscando dossiês de crédito…" />;
  const valorDossie = (d: (typeof lista.dados)[number]) =>
    d.operacao === "locacao_fiador" ? `aluguel ${reais(d.aluguelCentavos)}` : reais(d.valorBemCentavos);
  return lista.dados.length === 0 ? (
    <Vazio>
      Nenhum dossiê de crédito com esta pessoa.{" "}
      <Link to="/plataforma/analise-credito">Abrir um dossiê na análise de crédito</Link> para consultar Receita, PEP e
      sanções e histórico de aluguel com o consentimento dela.
    </Vazio>
  ) : (
    <table className="plat-tabela">
      <thead>
        <tr>
          <th>Dossiê</th>
          <th>Operação</th>
          <th>Etapa</th>
          <th className="num">Valor</th>
          <th>Atualizado</th>
        </tr>
      </thead>
      <tbody>
        {lista.dados.map((d) => (
          <tr key={d.id}>
            <td>
              <Link to={`/plataforma/analise-credito?dossie=${d.id}`}>{d.numero}</Link>
              {d.exemplo ? " (exemplo)" : ""}
            </td>
            <td>{OPERACAO[d.operacao] ?? d.operacao}</td>
            <td>{ETAPA[d.etapa] ?? d.etapa}</td>
            <td className="num">{valorDossie(d)}</td>
            <td>{dataHora(d.atualizadoEm)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Dígitos verificadores do CPF (módulo 11): CPF inválido nem vai ao servidor. */
function cpfValido(cpf: string) {
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (const n of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[n])) return false;
  }
  return true;
}

/**
 * Certidões para a diligência da compra e da locação (Código Civil, art. 1.647, e Lei 7.433/1985). A página só
 * aponta os portais oficiais: a emissão é feita lá, pela equipe ou pela própria pessoa, e o documento vai para o
 * dossiê de crédito.
 */
const CERTIDOES = [
  {
    orgao: "Receita Federal",
    servico: "Comprovante de situação cadastral no CPF",
    link: "https://servicos.receita.fazenda.gov.br/servicos/cpf/consultasituacao/consultapublica.asp",
  },
  { orgao: "SEFAZ-MT", servico: "Certidão negativa de débitos estaduais", link: "https://www.sefaz.mt.gov.br/cnd/" },
  { orgao: "CENPROT", servico: "Consulta gratuita de protestos", link: "https://site.cenprotnacional.org.br/" },
  { orgao: "TJMT", servico: "Certidão de distribuição cível e de falências", link: "https://sec.tjmt.jus.br/" },
  {
    orgao: "TST",
    servico: "Certidão negativa de débitos trabalhistas (CNDT)",
    link: "https://www.tst.jus.br/certidao",
  },
  { orgao: "ONR", servico: "Pesquisa de bens e matrículas de imóveis", link: "https://registradores.onr.org.br/" },
  {
    orgao: "Prefeitura de Tangará da Serra",
    servico: "Certidão negativa municipal (IPTU e ITBI)",
    link: "https://tangaradaserra.mt.gov.br/",
  },
  {
    orgao: "Banco Central",
    servico: "Registrato (SCR): só a própria pessoa emite, com conta gov.br",
    link: "https://www.bcb.gov.br/cidadaniafinanceira/registrato",
  },
] as const;

type Achado = Awaited<ReturnType<typeof api.pessoas.clientes.pesquisar.mutate>>[number];

export default function ConsultaCpfPage() {
  const [cpf, setCpf] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [achados, setAchados] = useState<Achado[] | null>(null);
  const [pessoaId, setPessoaId] = useState("");
  const consultar = async (e: FormEvent) => {
    e.preventDefault();
    setPessoaId("");
    if (!cpfValido(cpf)) {
      setErro("Confira os onze dígitos do CPF.");
      setAchados(null);
      return;
    }
    setErro(null);
    setOcupado(true);
    try {
      // Pelo corpo da requisição (mutation): o CPF não vai para a URL nem para o log de acesso.
      const r = await api.pessoas.clientes.pesquisar.mutate({ termo: cpf.replace(/\D/g, ""), limite: 20 });
      const ativos = r.filter((p) => p.status !== "anonimizada");
      setAchados(ativos);
      if (ativos.length === 1) setPessoaId(ativos[0]!.id);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível consultar agora.");
    } finally {
      setOcupado(false);
    }
  };
  return (
    <div className="grupo-pagina">
      <header className="grupo-cabecalho">
        <h1>
          <ShieldCheck aria-hidden size={22} /> Consulta para crédito
        </h1>
        <p className="grupo-ajuda">
          Busca o CPF no Cliente 360 e mostra os dossiês de crédito da pessoa. A análise imobiliária (nota explicável,
          capacidade de pagamento e garantia sugerida) fica no dossiê, com cada dado mostrando a fonte e a data.
        </p>
      </header>
      <form className="grupo-cartao grupo-form" aria-label="Consultar CPF no Cliente 360" onSubmit={consultar}>
        <label>
          CPF
          <input
            inputMode="numeric"
            autoComplete="off"
            value={cpf}
            onChange={(e) => setCpf(e.target.value)}
            maxLength={14}
            aria-invalid={!!erro}
            aria-describedby={erro ? "consulta-cpf-erro" : undefined}
          />
        </label>
        <button className="plat-botao" type="submit" disabled={ocupado}>
          Consultar CPF
        </button>
        {erro && (
          <p id="consulta-cpf-erro" className="grupo-aviso" role="alert">
            {erro}
          </p>
        )}
      </form>
      {achados && (
        <section className="grupo-cartao" aria-label="Cadastros encontrados">
          {achados.length === 0 ? (
            <Vazio>
              Nenhum cadastro ativo com este CPF no Cliente 360. Cadastre a pessoa no{" "}
              <Link to="/plataforma/cliente-360/pre-cadastros">pré-cadastro do Cliente 360</Link> antes de abrir um
              dossiê.
            </Vazio>
          ) : (
            <ul className="cred-lista-simples">
              {achados.map((p) => (
                <li key={p.id}>
                  <Link to={`/plataforma/cliente-360/${p.id}`}>{p.nome}</Link>
                  {p.cidade ? ` · ${p.cidade}` : ""}{" "}
                  <button className="plat-botao sec peq" type="button" onClick={() => setPessoaId(p.id)}>
                    Dossiês de crédito
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {pessoaId && (
        <section className="grupo-cartao" aria-label="Dossiês de crédito da pessoa">
          <h2>Dossiês de crédito</h2>
          <Dossies pessoaId={pessoaId} />
        </section>
      )}
      {pessoaId && <GrafoRelacionamento360 pessoaId={pessoaId} />}
      {pessoaId && <FichaCredito360 pessoaId={pessoaId} />}
      <section className="grupo-cartao" aria-label="Certidões nos portais oficiais">
        <h2>Certidões nos portais oficiais</h2>
        <p className="grupo-ajuda">Emita no portal do órgão e anexe ao dossiê de crédito.</p>
        <ul className="cred-lista-simples">
          {CERTIDOES.map((c) => (
            <li key={c.link}>
              <a href={c.link} target="_blank" rel="noopener noreferrer">
                {c.servico}
              </a>{" "}
              · {c.orgao}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
