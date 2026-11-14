import { Search } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api } from "../lib/api";
import { formatarCpf, validarCpf } from "../lib/formatadores";

type PessoaEncontrada = Awaited<ReturnType<typeof api.pessoas.clientes.pesquisar.mutate>>[number];

export default function ConsultaCpfPage() {
  const ambiente = useAmbiente();
  const [cpf, setCpf] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [pessoas, setPessoas] = useState<PessoaEncontrada[]>([]);

  async function consultar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPessoas([]);
    if (!validarCpf(cpf)) {
      setMensagem("Confira os onze dígitos do CPF.");
      return;
    }

    setOcupado(true);
    setMensagem("");
    try {
      const encontradas = await api.pessoas.clientes.pesquisar.mutate({ termo: cpf.replace(/\D/g, ""), limite: 20 });
      const ativas = encontradas.filter((pessoa) => pessoa.tipo === "PF" && pessoa.status === "ativa");
      setPessoas(ativas);
      if (!ativas.length) setMensagem("Nenhum cadastro ativo foi encontrado para este CPF.");
    } catch {
      setMensagem("Não foi possível consultar o Cliente 360. Confira seu acesso e tente novamente.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="grupo-cartao">
      <h1>Consulta CPF 360</h1>
      <p>Consulte o cadastro interno da pessoa e confira os registros de origem na ficha do Cliente 360.</p>
      {ambiente && temPermissao(ambiente, "pessoas.ler") && (
        <dl>
          <dt>Fonte da consulta</dt>
          <dd>Cliente 360 · cadastro interno</dd>
          <dt>Situação cadastral na Receita Federal</dt>
          <dd>Não consultada nesta tela</dd>
          <dt>Score individual de crédito</dt>
          <dd>Indisponível · consulta a birô de crédito ainda não integrada</dd>
        </dl>
      )}
      {ambiente && !temPermissao(ambiente, "pessoas.ler") ? (
        <p role="status">Seu perfil precisa de acesso ao Cliente 360 para consultar cadastros.</p>
      ) : (
        <form className="grupo-form" aria-label="Consultar CPF no Cliente 360" onSubmit={consultar}>
          <label>
            CPF
            <input
              autoComplete="off"
              inputMode="numeric"
              maxLength={14}
              disabled={ocupado}
              required
              value={cpf}
              onChange={(e) => {
                setCpf(formatarCpf(e.target.value));
                setPessoas([]);
                setMensagem("");
              }}
            />
          </label>
          <div>
            <button type="submit" className="plat-botao" disabled={ocupado || !cpf}>
              <Search aria-hidden="true" />
              {ocupado ? "Consultando…" : "Consultar CPF"}
            </button>
          </div>
        </form>
      )}
      {mensagem && <p role="status">{mensagem}</p>}
      {pessoas.length > 1 && (
        <p role="status">
          Mais de um cadastro ativo foi encontrado para este CPF. Confira os registros de origem antes de usar qualquer
          ficha.
        </p>
      )}
      {!!pessoas.length && (
        <ul aria-label="Cadastros encontrados">
          {pessoas.map((pessoa) => (
            <li key={pessoa.id}>
              <Link to={`/plataforma/cliente-360/${encodeURIComponent(pessoa.id)}`}>{pessoa.nome}</Link>
              {pessoa.cidade && ` · ${pessoa.cidade}`}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
