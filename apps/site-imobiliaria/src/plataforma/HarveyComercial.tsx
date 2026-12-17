import { useCallback, useEffect, useState } from "react";
import { api, mensagemErro, SITE } from "../lib/api";

type Dados = Awaited<ReturnType<typeof api.automacao.harvey.listar.query>>;
type Prospecto = Dados["itens"][number];
const criterios = {
  setor: "Setor compatível · 25 pontos",
  regiao: "Região atendida · 25 pontos",
  necessidade: "Necessidade confirmada · 30 pontos",
  fonte: "Fonte conferida · 20 pontos",
};
function Revisao({
  item,
  dados,
  salvar,
}: {
  item: Prospecto;
  dados: Dados;
  salvar: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  const [evidencias, setEvidencias] = useState(item.evidencias);
  const [texto, setTexto] = useState(
    item.texto ||
      `Olá, equipe da ${item.nome}. Somos da Guimarães Construtora. Podemos conversar para entender se há uma necessidade imobiliária em que possamos ajudar?`,
  );
  const [ocupado, setOcupado] = useState(false);
  const alterado = texto !== item.texto || JSON.stringify(evidencias) !== JSON.stringify(item.evidencias);
  async function executar(fn: () => Promise<unknown>) {
    setOcupado(true);
    try {
      await salvar(fn);
    } finally {
      setOcupado(false);
    }
  }
  return (
    <article className="grupo-cartao">
      <h3>{item.nome}</h3>
      <p>
        {item.setor || "Setor não informado"} · Origem Harvey: {item.estadoOrigem} · Versão {item.versao}
      </p>
      <p>
        {item.fonte ? (
          <a href={item.fonte} target="_blank" rel="noreferrer">
            Conferir origem pública
          </a>
        ) : (
          "Origem HTTPS ausente: aprovação bloqueada."
        )}
      </p>
      <p>
        <strong>{item.pontuacao}/100</strong> · Pontuação por evidências confirmadas pela equipe, sem previsão de
        conversão.
      </p>
      {item.motivos.length > 0 && (
        <ul>
          {item.motivos.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      <fieldset disabled={ocupado || !dados.podeExecutar}>
        <legend>Conferência comercial</legend>
        {(Object.keys(criterios) as (keyof typeof criterios)[]).map((chave) => (
          <label key={chave} style={{ display: "block", margin: "10px 0" }}>
            <input
              type="checkbox"
              checked={evidencias[chave]}
              onChange={(e) => setEvidencias({ ...evidencias, [chave]: e.target.checked })}
            />{" "}
            {criterios[chave]}
          </label>
        ))}
        <label style={{ display: "block" }}>
          Texto para revisão · modelo editável, sem geração por IA
          <textarea
            rows={5}
            maxLength={2000}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            style={{ width: "100%", boxSizing: "border-box" }}
          />
        </label>
        <button
          type="button"
          className="plat-botao sec"
          disabled={texto.trim().length < 10 || !alterado}
          onClick={() =>
            executar(() =>
              api.automacao.harvey.revisar.mutate({ site: SITE, id: item.id, versao: item.versao, evidencias, texto }),
            )
          }
        >
          Salvar revisão
        </button>
      </fieldset>
      <p role="status">
        {item.aprovacao
          ? `Texto aprovado em ${new Date(item.aprovacao.em).toLocaleString("pt-BR")}. Nenhuma mensagem enviada.`
          : "Aguardando revisão e aprovação do texto."}
      </p>
      <button
        type="button"
        className="plat-botao"
        disabled={
          ocupado ||
          !dados.podeAprovar ||
          alterado ||
          !!item.aprovacao ||
          item.pontuacao < 70 ||
          !item.evidencias.fonte ||
          !item.evidencias.necessidade ||
          item.estadoOrigem !== "new"
        }
        onClick={() =>
          executar(() => api.automacao.harvey.aprovar.mutate({ site: SITE, id: item.id, versao: item.versao }))
        }
      >
        Aprovar texto salvo
      </button>
      {alterado && <p>Salve as alterações antes de aprovar. Editar remove a aprovação anterior.</p>}
      <details>
        <summary>Histórico desta empresa</summary>
        <ol>
          {item.historico.map((h, i) => (
            <li key={`${h.em}-${h.acao}-${h.por}-${i.toString()}`}>
              {new Date(h.em).toLocaleString("pt-BR")} · {h.acao} · {h.por}
            </li>
          ))}
        </ol>
      </details>
    </article>
  );
}
export default function HarveyComercial() {
  const [limite, setLimite] = useState(12);
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const carregar = useCallback(async () => setDados(await api.automacao.harvey.listar.query({ site: SITE })), []);
  useEffect(() => {
    carregar().catch((e) => setErro(mensagemErro(e)));
  }, [carregar]);
  async function salvar(fn: () => Promise<unknown>) {
    setErro("");
    try {
      await fn();
      await carregar();
    } catch (e) {
      setErro(mensagemErro(e));
    }
  }
  async function importar(arquivo: File) {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      if (arquivo.size > 200_000) throw new Error("Use um JSON de até 200 KB.");
      const bruto: unknown = JSON.parse(await arquivo.text());
      if (!Array.isArray(bruto) || !bruto.length || bruto.length > 100)
        throw new Error("O JSON deve conter uma lista de 1 a 100 empresas.");
      // Dados pessoais e textos do modelo upstream nem sequer são enviados à API.
      const itens = bruto.map((r) => {
        if (!r || typeof r !== "object") throw new Error("Registro inválido no arquivo.");
        return { id: r.id, company: r.company, industry: r.industry, source_url: r.source_url, status: r.status };
      });
      const r = await api.automacao.harvey.importar.mutate({ site: SITE, itens });
      setAviso(
        `${r.importados} empresas importadas; ${r.repetidos} registros já existentes. Nenhum contato realizado.`,
      );
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível importar o arquivo.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section aria-labelledby="harvey-titulo" className="grupo-cartao">
      <p className="grupo-eyebrow">Harvey comercial · ponte de dados e revisão</p>
      <h2 id="harvey-titulo">Prospecção com evidências</h2>
      <p>Traga empresas do Harvey, confirme a compatibilidade e revise cada abordagem antes de aprovar.</p>
      <p className="grupo-aviso">
        Runtime de prospecção, envio, respostas, agenda e sincronização com pedidos ainda não conectados. Aprovar o
        texto não autoriza envio nem comprova consentimento.{" "}
        {dados?.modo === "memoria"
          ? "Piloto em memória: os registros se perdem ao reiniciar."
          : dados
            ? "Registros persistidos no banco da plataforma."
            : "Conferindo armazenamento…"}
      </p>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      {aviso && <p role="status">{aviso}</p>}
      <details>
        <summary>Como importar do Harvey</summary>
        <p>
          No Harvey instalado por sua equipe, salve a resposta JSON de /api/prospects. Este importador aceita os campos
          id, company, industry, source_url e status. Limite: 100 registros por arquivo. Nomes pessoais, e-mails,
          telefones e pontuações do modelo são descartados.
        </p>
        <p>
          Reimportar preserva a revisão local; um estado externo de contato invalida a aprovação. A fonte precisa usar
          HTTPS para permitir revisão.
        </p>
        <a href="https://github.com/ethanplusai/harvey" target="_blank" rel="noreferrer">
          Projeto de origem · licença MIT
        </a>
      </details>
      <label style={{ display: "block", margin: "16px 0" }}>
        Importar empresas · JSON do Harvey
        <input
          type="file"
          accept=".json,application/json"
          disabled={ocupado || !dados?.podeExecutar}
          onChange={(e) => {
            const arquivo = e.target.files?.[0];
            e.target.value = "";
            if (arquivo) void importar(arquivo);
          }}
        />
      </label>
      <button type="button" className="plat-botao sec" disabled={ocupado} onClick={() => salvar(carregar)}>
        Atualizar empresas
      </button>
      {dados && (
        <p>
          {dados.itens.length} empresas · {dados.itens.filter((i) => i.aprovacao).length} textos aprovados
        </p>
      )}
      {dados?.itens.length === 0 && <p>Importe um lote para começar. Nenhuma empresa de demonstração foi criada.</p>}
      <div className="grupo-integracoes">
        {dados?.itens.slice(0, limite).map((item) => (
          <Revisao key={`${item.id}-${item.versao}`} item={item} dados={dados} salvar={salvar} />
        ))}
      </div>
      {dados && dados.itens.length > limite && (
        <button type="button" className="plat-botao sec" onClick={() => setLimite(limite + 12)}>
          Mostrar mais empresas
        </button>
      )}
    </section>
  );
}
