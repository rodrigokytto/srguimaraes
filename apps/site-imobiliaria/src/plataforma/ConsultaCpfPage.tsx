import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { formatarCpf, validarCpf } from "../lib/formatadores";
import "./grupo.css";

type Consulta = Awaited<ReturnType<typeof api.pessoas.clientes.consultarCpf.mutate>>;

export default function ConsultaCpfPage() {
  const [cpf, setCpf] = useState("");
  const [resultado, setResultado] = useState<Consulta>();
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function consultar(e: FormEvent) {
    e.preventDefault();
    setResultado(undefined);
    setErro("");
    if (!validarCpf(cpf)) {
      setErro("Confira os 11 dígitos do CPF.");
      return;
    }
    setOcupado(true);
    try {
      setResultado(await api.pessoas.clientes.consultarCpf.mutate({ cpf: cpf.replace(/\D/g, "") }));
    } catch {
      setErro("A consulta ao Cliente 360 falhou ou sua conta não tem permissão para acessar dados completos.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <h1>Consulta de CPF</h1>
          <p>Busque um CPF exato nos registros do Cliente 360 e confira a origem do cadastro.</p>
        </div>
      </header>
      <section className="grupo-cartao" aria-label="Busca por CPF">
        <form className="grupo-form" onSubmit={consultar} aria-busy={ocupado}>
          <label>
            CPF
            <input
              value={cpf}
              onChange={(e) => {
                setCpf(formatarCpf(e.target.value));
                setResultado(undefined);
                setErro("");
              }}
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00"
              disabled={ocupado}
              required
            />
          </label>
          <div className="grupo-acoes">
            <button className="plat-botao" type="submit" disabled={ocupado}>
              {ocupado ? "Consultando…" : "Consultar Cliente 360"}
            </button>
          </div>
        </form>
        {erro && <p role="alert">{erro}</p>}
        {resultado?.estado === "ausente" && <p role="status">CPF sem cadastro correspondente no Cliente 360.</p>}
        {resultado?.estado === "conflito" && (
          <p role="status">Mais de um cadastro corresponde a esse CPF. Revise o vínculo no Cliente 360.</p>
        )}
      </section>
      {resultado?.estado === "encontrado" && (
        <section className="grupo-cartao" aria-label="Resultado cadastral">
          <h2>{resultado.nome}</h2>
          <dl>
            <dt>Nascimento registrado</dt>
            <dd>{resultado.nascimento ?? "Não informado"}</dd>
            <dt>Última atualização do cadastro</dt>
            <dd>{new Date(resultado.atualizadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}</dd>
          </dl>
          <h3>Origem do CPF</h3>
          <ul>
            {resultado.origens.map((origem) => (
              <li key={origem.registroId}>
                {origem.empresa} · {origem.sistema} ·{" "}
                {origem.verificada ? "Verificado na origem" : "Informado na origem"}
              </li>
            ))}
          </ul>
          <Link className="plat-botao sec" to={`/plataforma/cliente-360/${resultado.id}?aba=revisoes`}>
            Abrir ficha e revisões no Cliente 360
          </Link>
        </section>
      )}
      <section className="grupo-cartao" aria-label="Fontes externas">
        <h2>Fontes externas</h2>
        <ul>
          <li>Receita Federal e Serpro · consulta cadastral ainda não integrada.</li>
          <li>Datavalid · validação de dados informados ainda não integrada.</li>
          <li>Open Finance e birôs · dados financeiros e restrições ainda não consultados por esta tela.</li>
        </ul>
      </section>
    </div>
  );
}
