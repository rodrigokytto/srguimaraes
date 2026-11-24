import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import { temPermissao, useAmbiente } from "../lib/ambiente";

const ROTULOS: Record<string, string> = {
  cnpj: "CNPJ", razaoSocial: "Razão social", nomeFantasia: "Nome fantasia", situacaoCadastral: "Situação cadastral",
  municipio: "Município", uf: "UF", cnaePrincipal: "CNAE principal", atividadePrincipal: "Atividade principal",
  naturezaJuridica: "Natureza jurídica", inicioAtividade: "Início das atividades", porte: "Porte", capitalSocialReais: "Capital social (R$)",
  opcaoSimples: "Optante pelo Simples", opcaoMei: "Optante pelo MEI", dataSituacaoCadastral: "Data da situação cadastral",
  endereco: "Endereço cadastral", cep: "CEP", logradouro: "Logradouro", numero: "Número", complemento: "Complemento", bairro: "Bairro",
  contato: "Contato informado pela fonte", email: "E-mail", telefone1: "Telefone 1", telefone2: "Telefone 2",
  atividadesSecundarias: "Atividades secundárias", codigo: "Código", descricao: "Descrição", quadroSocietario: "Quadro societário retornado pela fonte",
  nome: "Nome", qualificacao: "Qualificação", entradaSociedade: "Entrada na sociedade", codigoIbge: "Código IBGE",
};

function DadosRecebidos({ dados }: { dados: unknown }) {
  if (dados == null || dados === "") return <span>Não informado pela fonte</span>;
  if (typeof dados === "boolean") return <span>{dados ? "Sim" : "Não"}</span>;
  if (Array.isArray(dados)) return dados.length
    ? <ul>{dados.map((v, i) => <li key={i}><DadosRecebidos dados={v} /></li>)}</ul>
    : <span>Nenhum registro retornado nesta seção; isso não comprova ausência de vínculos.</span>;
  if (typeof dados === "object") return <dl>{Object.entries(dados).map(([campo, valor]) => <div key={campo} style={{ padding: "0.35rem 0", overflowWrap: "anywhere" }}><dt><strong>{ROTULOS[campo] ?? campo}</strong></dt><dd style={{ marginLeft: "1rem" }}><DadosRecebidos dados={valor} /></dd></div>)}</dl>;
  return <span>{String(dados)}</span>;
}

export default function ConsultaFontesReais() {
  const ambiente = useAmbiente();
  const [tipo, setTipo] = useState<"cnpj" | "cep">("cnpj");
  const [identificador, setIdentificador] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState<Awaited<ReturnType<typeof api.consulta360.consultarFonteAberta.mutate>> | null>(null);
  const consultar = async (e: FormEvent) => {
    e.preventDefault(); setResultado(null); setErro(""); setOcupado(true);
    try { setResultado(await api.consulta360.consultarFonteAberta.mutate({ tipo, identificador })); }
    catch (e) { setErro(mensagemErro(e)); }
    finally { setOcupado(false); }
  };
  const exportar = () => {
    if (!resultado) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(resultado, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = `consulta-cadastral-${new Date().toISOString().slice(0,10)}.json`;
    a.click(); URL.revokeObjectURL(url);
  };
  return <div className="grupo-pagina">
    <header className="plat-topo"><div><h1>Consulta 360 · Dados de fontes reais</h1><p>Consulte os dados cadastrais disponíveis e confira a origem de cada resultado.</p></div><Link to="/plataforma/integracoes#bureaus-credito">Configurar provedores</Link></header>
    <section className="grupo-cartao" aria-labelledby="fontes-disponiveis">
      <h2 id="fontes-disponiveis">Consulta cadastral gratuita</h2>
      <p>CNPJ: BrasilAPI / Minha Receita. CEP: ViaCEP. Dados sujeitos à atualização da fonte.</p>
      <form onSubmit={consultar} style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "end" }}>
        <label>Fonte <select value={tipo} disabled={ocupado} onChange={e => { setTipo(e.target.value as "cnpj" | "cep"); setIdentificador(""); setResultado(null); setErro(""); }}><option value="cnpj">Cadastro de empresa · CNPJ</option><option value="cep">Endereço postal · CEP</option></select></label>
        <label>{tipo === "cnpj" ? "CNPJ" : "CEP"} <input inputMode="numeric" required maxLength={20} disabled={ocupado} value={identificador} onChange={e => { setIdentificador(e.target.value); setResultado(null); setErro(""); }} /></label>
        <button type="submit" className="plat-botao" disabled={ocupado || !temPermissao(ambiente,"consulta360.consultar")}>{ocupado ? "Consultando fonte…" : "Consultar"}</button>
      </form>
      {erro && <p role="alert">{erro}</p>}
    </section>
    {resultado && <section className="grupo-cartao" aria-labelledby="resultado-real" aria-live="polite">
      <h2 id="resultado-real">Resultado cadastral</h2>
      <p>Fonte: <strong>{String(resultado.fonte)}</strong> · Obtido em {new Date(String(resultado.consultadoEm)).toLocaleString("pt-BR")}{resultado.emCache ? " · Retorno em cache" : ""}</p>
      <p>{String(resultado.aviso)}</p><DadosRecebidos dados={resultado.dados} />
      {temPermissao(ambiente,"consulta360.exportar") && <button type="button" className="plat-botao" onClick={exportar}>Baixar resultado JSON com fonte e data</button>}
    </section>}
    <section className="grupo-cartao" aria-labelledby="cobertura-consulta">
      <h2 id="cobertura-consulta">Cobertura e pendências</h2>
      <p>Dados de CPF, score, restrições, renda, patrimônio e vínculos familiares: não consultados por estas fontes. Nenhum parecer de crédito é gerado a partir do cadastro público.</p>
      <p>Serasa, Equifax Boa Vista, SPC e Quod: aguardando contratação do produto, credenciais e homologação. A API de cada provedor precisa ser validada antes de liberar a consulta no sistema.</p>
      <p>O resultado não é uma certidão fiscal nem uma comprovação de renda. Campos ausentes permanecem identificados como não informados.</p>
    </section>
  </div>;
}
