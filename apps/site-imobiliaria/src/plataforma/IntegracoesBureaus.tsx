import { useCarregar } from "../lib/marca";
import { useState, type FormEvent } from "react";
import { api, mensagemErro } from "../lib/api";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { Carregando, Erro } from "./comum";

export default function IntegracoesBureaus() {
  const ambiente = useAmbiente();
  const [tipo, setTipo] = useState<"cnpj" | "cep">("cnpj");
  const [identificador, setIdentificador] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState<Awaited<ReturnType<typeof api.consulta360.consultarFonteAberta.mutate>> | null>(null);
  const consultar = async (e: FormEvent) => {
    e.preventDefault();
    setOcupado(true); setErro(""); setResultado(null);
    try { setResultado(await api.consulta360.consultarFonteAberta.mutate({ tipo, identificador })); }
    catch (e) { setErro(mensagemErro(e)); }
    finally { setOcupado(false); }
  };
  const r = useCarregar(() => api.consulta360.integracoesBureaus.query(), []);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando requisitos dos bureaus…" />;
  return (
    <section className="grupo-cartao" id="bureaus-credito" aria-labelledby="titulo-bureaus">
      <h2 id="titulo-bureaus">Consulta 360 · Bureaus de crédito</h2>
      <p>Contratação e homologação pendentes. As consultas de crédito ainda não estão disponíveis.</p>
      <p>E-mail para cadastro: <strong>rodrigo.goncalves@kytto.com.br</strong>.</p>
      <details>
        <summary>Fontes gratuitas · Consultar CNPJ ou CEP</summary>
        <p>Consultas pontuais na BrasilAPI e no ViaCEP, sem cadastro ou chave de API. O resultado mostra somente os campos recebidos da fonte.</p>
        {temPermissao(ambiente, "consulta360.consultar") && <form onSubmit={consultar}>
          <label>Tipo de consulta <select value={tipo} disabled={ocupado} onChange={(e) => { setTipo(e.target.value as "cnpj" | "cep"); setIdentificador(""); setResultado(null); setErro(""); }}>
            <option value="cnpj">CNPJ · BrasilAPI</option><option value="cep">CEP · ViaCEP</option>
          </select></label>
          <label>{tipo === "cnpj" ? "CNPJ" : "CEP"} <input required inputMode="numeric" maxLength={20} value={identificador} disabled={ocupado} onChange={(e) => { setIdentificador(e.target.value); setResultado(null); }} /></label>
          <button className="plat-botao" type="submit" disabled={ocupado}>{ocupado ? "Consultando…" : "Consultar fonte gratuita"}</button>
        </form>}
        {erro && <p role="alert">{erro}</p>}
        {resultado && <div role="status">
          <p>Fonte: {String(resultado.fonte)} · Consulta: {new Date(String(resultado.consultadoEm)).toLocaleString("pt-BR")} {resultado.emCache ? "· Em cache" : ""}</p>
          <dl>{Object.entries((resultado.dados ?? {}) as Record<string, unknown>).map(([campo, valor]) => <div key={campo}><dt>{campo}</dt><dd>{valor == null ? "Não informado pela fonte" : String(valor)}</dd></div>)}</dl>
          <p>{String(resultado.aviso)}</p>
        </div>}
        <p>Limite local: 10 consultas por minuto por organização e cache de uma hora por registro. Instâncias distintas mantêm limites separados. Não executar varredura de bases.</p>
      </details>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
        {r.dados.map((p) => (
          <article key={p.id}>
            <h3>{p.nome}</h3>
            <p>{p.produto}</p>
            <p><strong>Aguardando contratação e homologação</strong></p>
            <ul>{p.requisitos.map((requisito) => <li key={requisito}>{requisito}</li>)}</ul>
            <a href={p.url} target="_blank" rel="noopener noreferrer">Abrir site oficial</a>
            {" · "}
            <a href={p.documentacao} target="_blank" rel="noopener noreferrer">Documentação oficial</a>
          </article>
        ))}
      </div>
      <p>A liberação depende das credenciais, do produto contratado e da validação do retorno oficial. Não informe senhas neste painel.</p>
    </section>
  );
}
