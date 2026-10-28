import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
export default function NovoCliente360() {
  const [abrir, setAbrir] = useState(false);
  return (
    <section className="grupo-cartao">
      <button type="button" className="plat-botao" onClick={() => setAbrir(!abrir)}>
        {abrir ? "Fechar cadastro" : "Cadastrar cliente / interessado"}
      </button>
      {abrir && <Formulario />}
    </section>
  );
}
function Formulario() {
  const r = useCarregar(() => api.crm.comercial.empresas.query(), []),
    ir = useNavigate();
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  const [chave] = useState(() => crypto.randomUUID());
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const empresas = r.dados;
  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ocupado) return;
    const f = new FormData(e.currentTarget);
    const empresa = empresas.find((e) => e.id === f.get("empresa"));
    if (!empresa) return;
    setOcupado(true);
    setErro("");
    try {
      const telefone = String(f.get("telefone") ?? "").trim(),
        email = String(f.get("email") ?? "").trim();
      const c = await api.pessoas.clientes.identificar.mutate({
        empresaId: empresa.id,
        empresaTipo:
          empresa.origem === "imobiliaria" ? "imobiliaria" : empresa.origem === "construtora" ? "construtora" : "otica",
        empresaNome: empresa.nome,
        sistema: "crm_casanova",
        idExterno: chave,
        nome: String(f.get("nome") ?? ""),
        telefones: telefone ? [telefone] : [],
        emails: email ? [email] : [],
        vinculos: ["cliente"],
        consentimentos: f.get("contato")
          ? [{ finalidade: "atendimento", situacao: "concedido", canal: "cadastro_equipe", baseLegal: "consentimento" }]
          : [],
      });
      ir(`/plataforma/cliente-360/${c.pessoaId}`);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <form className="c360-ficha-editor" onSubmit={salvar}>
      <h3>Novo cliente ou interessado</h3>
      <fieldset disabled={ocupado}>
        <legend>Dados para começar o atendimento</legend>
        <label>
          Empresa
          <select name="empresa" required>
            {empresas.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nome do cliente
          <input name="nome" minLength={2} maxLength={200} required autoComplete="name" />
        </label>
        <label>
          Telefone do cliente
          <input name="telefone" maxLength={30} type="tel" autoComplete="tel" />
        </label>
        <label>
          E-mail do cliente
          <input name="email" maxLength={254} type="email" autoComplete="email" />
        </label>
        <label>
          <input type="checkbox" name="contato" />
          Cliente autorizou contato para este atendimento, confirmado pela equipe
        </label>
      </fieldset>
      <p>
        Dados iguais podem indicar duplicidade e passam pelas regras de revisão do Cliente 360. Este cadastro não
        autoriza ofertas entre empresas.
      </p>
      {erro && <p role="alert">{erro}</p>}
      <button className="plat-botao" type="submit" disabled={ocupado}>
        {ocupado ? "Salvando…" : "Salvar cliente e abrir ficha 360"}
      </button>
    </form>
  );
}
