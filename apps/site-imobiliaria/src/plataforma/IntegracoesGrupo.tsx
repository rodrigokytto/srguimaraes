import { ExternalLink, Plug, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./grupo.css";

const ESTADO = {
  pendente: "Pendente / depende de configuração",
  configurada: "Configurada · falta homologar",
  validada: "Capacidade verificada",
  falha: "Falha na verificação",
};
export default function IntegracoesGrupo() {
  const ambiente = useAmbiente();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [filtro, setFiltro] = useState("Todas");
  const r = useCarregar(() => api.integracoes.listar.query({ site: SITE }), []);
  const verificar = async () => {
    setOcupado(true);
    setErro("");
    try {
      await api.integracoes.verificar.mutate({ site: SITE });
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  const categorias = useMemo(
    () => (r.dados ? ["Todas", ...new Set(r.dados.map((i) => i.categoria))] : ["Todas"]),
    [r.dados],
  );
  const itens = r.dados?.filter((i) => filtro === "Todas" || i.categoria === filtro) ?? [];
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando capacidades, APIs e referências Git…" />;
  const validas = r.dados.filter((i) => i.estado === "validada").length;
  const pendentes = r.dados.filter((i) => i.estado === "pendente").length;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Conectores, dados públicos e automação por eventos</span>
          <h1>Central de integrações</h1>
          <p>
            Cada fonte informa domínio, método, frequência, licença, base legal, referência Git e o que ainda precisa de
            credencial ou contrato.
          </p>
        </div>
        <button
          type="button"
          className="plat-botao"
          disabled={ocupado || !temPermissao(ambiente, "integracoes.verificar")}
          onClick={verificar}
        >
          <RefreshCw size={16} aria-hidden="true" />
          {ocupado ? "Verificando…" : "Sincronizar fontes públicas"}
        </button>
      </header>
      <section className="plat-numeros" aria-label="Resumo das integrações">
        <div className="plat-numero">
          <span>Catálogo</span>
          <strong>{r.dados.length}</strong>
        </div>
        <div className="plat-numero">
          <span>Verificadas agora</span>
          <strong>{validas}</strong>
        </div>
        <div className="plat-numero">
          <span>Pendentes de contrato/configuração</span>
          <strong>{pendentes}</strong>
        </div>
      </section>
      <p className="grupo-aviso">
        A sincronização acima consulta apenas IBGE e Banco Central, não envia dados de clientes e registra a
        proveniência. SDK instalado, feed local ou referência Git não significam API homologada, emissão fiscal,
        atendimento WhatsApp ou publicação em portal concluídos.
      </p>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      <fieldset className="grupo-filtros">
        <legend className="so-leitor">Filtrar integrações por categoria</legend>
        {categorias.map((categoria) => (
          <button
            key={categoria}
            type="button"
            className={filtro === categoria ? "ativo" : ""}
            onClick={() => setFiltro(categoria)}
            aria-pressed={filtro === categoria}
          >
            {categoria}
          </button>
        ))}
      </fieldset>
      <section className="grupo-integracoes" aria-label="Catálogo de integrações">
        {itens.map((i) => (
          <article className="grupo-cartao" key={i.id}>
            <div className="grupo-topo">
              <Plug size={20} aria-hidden="true" />
              <span className={`grupo-status ${i.estado}`}>
                {i.id === "vrsync" && i.estado === "validada" ? "XML local disponível" : ESTADO[i.estado]}
              </span>
            </div>
            <p className="grupo-eyebrow">{i.categoria}</p>
            <h2>{i.nome}</h2>
            <p>{i.capacidade}</p>
            <p className="grupo-ajuda">{i.detalhe}</p>
            <div className="grupo-tags">
              <span>{i.via}</span>
              <span>{i.frequencia}</span>
              <span>{i.automatico ? "Por evento/rotina" : "Assistida ou referência"}</span>
            </div>
            <p className="grupo-ajuda">
              <strong>Domínios:</strong> {i.dominios.join(" · ")}
              <br />
              <strong>Base legal/licença:</strong> {i.baseLegal}
            </p>
            {i.pendencias.length > 0 && (
              <ul>
                {i.pendencias.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
            <div className="grupo-links">
              {i.documentacao.map((url) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  Documentação <ExternalLink size={13} aria-hidden="true" />
                </a>
              ))}
              {i.referenciasGit.map((url) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  Git público <ExternalLink size={13} aria-hidden="true" />
                </a>
              ))}
            </div>
            {i.verificadaEm && (
              <p className="grupo-ajuda">Última verificação: {new Date(i.verificadaEm).toLocaleString("pt-BR")}</p>
            )}
          </article>
        ))}
      </section>
      <section className="grupo-cartao">
        <h2>Regra de operação</h2>
        <p>
          Integrações externas entram por adaptador, evento idempotente e trilha de auditoria. Quando a fonte não possui
          API pública, o cartão permanece como contrato, convênio ou processo assistido; não fazemos scraping de
          concorrentes nem usamos clientes WhatsApp não oficiais.
        </p>
      </section>
    </div>
  );
}
